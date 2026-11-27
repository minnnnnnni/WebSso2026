const resources = new Set(['library', 'session', 'signup', 'login', 'logout', 'posts', 'popular', 'likes', 'liked']);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const resource = url.searchParams.get('resource');
    const postId = url.searchParams.get('postId');
    const reply = (error, status) => Response.json({ error }, {
      status, headers: { 'cache-control': 'private, no-store' },
    });
    if (!resources.has(resource)) return reply('NOT_FOUND', 404);
    if (postId !== null && (resource !== 'posts' || !/^[a-z0-9-]{1,64}$/.test(postId))) return reply('NOT_FOUND', 404);
    const methods = postId ? ['GET', 'PATCH', 'DELETE'] : ['GET', 'POST'];
    if (!methods.includes(request.method)) return reply('METHOD_NOT_ALLOWED', 405);
    if (request.method !== 'GET' && (request.headers.get('origin') !== url.origin
      || request.headers.get('x-websso-request') !== '1')) return reply('FORBIDDEN', 403);

    const worker = process.env.WEBSSO_WORKER_URL;
    const secret = process.env.API_PROXY_SECRET;
    if (!worker || !secret) return reply('SERVICE_UNAVAILABLE', 503);

    const headers = new Headers({
      'accept-encoding': 'identity',
      'x-websso-proxy': secret,
      'x-websso-client': request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() || 'unknown',
    });
    for (const name of ['cookie', 'content-type', 'x-websso-request']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    try {
      const body = request.method === 'GET' ? undefined : await request.arrayBuffer();
      if (body && body.byteLength > (resource === 'posts' ? 128 * 1024 : 4096)) {
        return reply('INVALID_INPUT', 400);
      }
      const upstream = await fetch(new URL(`/api/v1/${resource}${postId ? `/${postId}` : ''}`, worker), {
        method: request.method, headers, body, redirect: 'error',
      });
      // Fetch may decode the body while leaving the original wire headers intact.
      const responseHeaders = new Headers(upstream.headers);
      responseHeaders.delete('content-encoding');
      responseHeaders.delete('content-length');
      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      });
    } catch {
      return reply('SERVICE_UNAVAILABLE', 503);
    }
  },
};
