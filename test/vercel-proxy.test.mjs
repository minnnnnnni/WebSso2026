import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import proxy from '../api/websso.mjs';

test('forwards decoded Worker JSON with the original status and session cookie', async (t) => {
  const payload = { prompts: [{ text: '오늘의 글감' }] };
  const cookie = 'websso_session=test; Path=/; HttpOnly';
  const compressed = gzipSync(JSON.stringify(payload));
  const requests = [];
  const worker = createServer((request, response) => {
    requests.push([request.method, request.url]);
    response.writeHead(200, {
      'cache-control': 'private, no-store',
      'content-encoding': 'gzip',
      'content-length': compressed.length,
      'content-type': 'application/json',
      'set-cookie': cookie,
    });
    response.end(compressed);
  });
  worker.listen(0, '127.0.0.1');
  await once(worker, 'listening');
  t.after(() => {
    worker.close();
    worker.closeAllConnections();
  });
  const env = {
    WEBSSO_WORKER_URL: `http://127.0.0.1:${worker.address().port}`,
    API_PROXY_SECRET: 'test-proxy-secret',
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }

  const response = await proxy.fetch(new Request('https://example.test/api/websso?resource=library'));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-encoding'), null);
  assert.equal(response.headers.get('content-length'), null);
  assert.equal(response.headers.get('set-cookie'), cookie);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), payload);

  const postUrl = 'https://example.test/api/websso?resource=posts&postId=my-post';
  const edit = await proxy.fetch(new Request(postUrl, {
    method: 'PATCH',
    headers: { origin: 'https://example.test', 'x-websso-request': '1' },
    body: JSON.stringify({ tag: 'fiction' }),
  }));
  assert.equal(edit.status, 200);
  await edit.arrayBuffer();
  const denied = await proxy.fetch(new Request(postUrl, {
    method: 'DELETE',
    headers: { origin: 'https://another.example', 'x-websso-request': '1' },
  }));
  assert.equal(denied.status, 403);
  assert.deepEqual(requests, [['GET', '/api/v1/library'], ['PATCH', '/api/v1/posts/my-post']]);
});
