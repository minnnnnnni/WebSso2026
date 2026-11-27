import type { Viewer } from '../src/content';

export interface Statement {
  bind(...values: (string | number)[]): Statement;
  run(): Promise<unknown>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}

export interface Env {
  DB: { prepare(sql: string): Statement };
  API_PROXY_SECRET: string;
  AUTH_PEPPER: string;
  DEMO_LOGIN_PASSWORD?: string;
  HOME_FEATURE?: string;
  LOCAL_AUTH?: string;
}

const encoder = new TextEncoder();
const sessionLifetime = 7 * 24 * 60 * 60;
const attemptWindow = 15 * 60;
const accountName = /^[a-z0-9_]{3,24}$/;

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function randomHex(size: number) {
  return hex(crypto.getRandomValues(new Uint8Array(size)));
}

async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}

function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export function isTrustedProxy(request: Request, env: Env) {
  return Boolean(env.API_PROXY_SECRET && equal(request.headers.get('x-websso-proxy') ?? '', env.API_PROXY_SECRET));
}

async function derivePassword(password: string, salt: string, pepper: string) {
  const pepperKey = await crypto.subtle.importKey('raw', encoder.encode(pepper), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const peppered = await crypto.subtle.sign('HMAC', pepperKey, encoder.encode(password));
  const key = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100_000,
  }, key, 256);
  return hex(new Uint8Array(bits));
}

function cookieName(env: Env) {
  return env.LOCAL_AUTH === '1' ? 'websso_session' : '__Host-websso_session';
}

function sessionCookie(env: Env, token: string, maxAge: number) {
  const secure = env.LOCAL_AUTH === '1' ? '' : '; Secure';
  return `${cookieName(env)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

async function sessionHash(request: Request, env: Env) {
  const entry = (request.headers.get('cookie') ?? '').split(';').map(value => value.trim())
    .find(value => value.startsWith(`${cookieName(env)}=`));
  const token = entry?.slice(cookieName(env).length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}

export async function getViewer(request: Request, env: Env): Promise<Viewer | null> {
  const hash = await sessionHash(request, env);
  if (!hash) return null;
  return env.DB.prepare(`
    SELECT accounts.id, accounts.username, accounts.display_name AS displayName
    FROM sessions JOIN accounts ON accounts.id = sessions.account_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).bind(hash, Math.floor(Date.now() / 1000)).first<Viewer>();
}

export function json(body: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ 'cache-control': 'private, no-store' });
  if (cookie) headers.set('set-cookie', cookie);
  return Response.json(body, { status, headers });
}

export async function readJsonBody(request: Request, maxBytes: number) {
  if (!request.headers.get('content-type')?.startsWith('application/json') || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const data: unknown = JSON.parse(text + decoder.decode());
    return data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

async function allowAttempt(env: Env, scope: string, max: number, now: number) {
  const row = await env.DB.prepare(`
    INSERT INTO auth_attempts (scope, window_start, attempts) VALUES (?1, ?2, 1)
    ON CONFLICT(scope) DO UPDATE SET
      attempts = CASE WHEN window_start <= ?3 THEN 1 ELSE attempts + 1 END,
      window_start = CASE WHEN window_start <= ?3 THEN ?2 ELSE window_start END
    RETURNING attempts
  `).bind(scope, now, now - attemptWindow).first<{ attempts: number }>();
  return Boolean(row && row.attempts <= max);
}

export async function handleAuth(request: Request, env: Env, action: string) {
  if (action === 'session' && request.method === 'GET') return json({ viewer: await getViewer(request, env) });
  if (request.method !== 'POST' || action === 'session') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  if (request.headers.get('x-websso-request') !== '1') return json({ error: 'FORBIDDEN' }, 403);

  if (action === 'logout') {
    const hash = await sessionHash(request, env);
    if (hash) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return json({ viewer: null }, 200, sessionCookie(env, '', 0));
  }

  if (!env.AUTH_PEPPER) return json({ error: 'AUTH_UNAVAILABLE' }, 503);
  const data = await readJsonBody(request, 4096);
  const demo = action === 'login' && data?.demo === true;
  if (demo && !env.DEMO_LOGIN_PASSWORD) return json({ error: 'DEMO_UNAVAILABLE' }, 503);
  const username = demo ? 'demo' : typeof data?.username === 'string' ? data.username.trim().toLowerCase() : '';
  const password = demo ? env.DEMO_LOGIN_PASSWORD ?? '' : typeof data?.password === 'string' ? data.password : '';
  const displayName = typeof data?.displayName === 'string' ? data.displayName.trim() : '';
  const signup = action === 'signup';
  if (!accountName.test(username) || password.length < 12 || password.length > 128
    || (signup && (!displayName || displayName.length > 30))) {
    return json({ error: 'INVALID_INPUT' }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const client = request.headers.get('x-websso-client') ?? 'unknown';
  const source = await digest(`${env.AUTH_PEPPER}:${client}`);
  if (!await allowAttempt(env, `client:${action}:${source}`, signup ? 8 : 30, now)
    || (!signup && !demo && !await allowAttempt(env, `login:${username}`, 10, now))) {
    return json({ error: 'TOO_MANY_ATTEMPTS' }, 429);
  }

  let viewer: Viewer;
  if (signup) {
    const id = crypto.randomUUID();
    const salt = randomHex(16);
    const hash = await derivePassword(password, salt, env.AUTH_PEPPER);
    const account = await env.DB.prepare(`
      INSERT INTO accounts (id, username, display_name, password_salt, password_hash)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(username) DO NOTHING
      RETURNING id, username, display_name AS displayName
    `).bind(id, username, displayName, salt, hash).first<Viewer>();
    if (!account) return json({ error: 'USERNAME_TAKEN' }, 409);
    viewer = account;
  } else {
    const account = await env.DB.prepare(`
      SELECT id, username, display_name AS displayName, password_salt AS salt, password_hash AS hash
      FROM accounts WHERE username = ?
    `).bind(username).first<Viewer & { salt: string; hash: string }>();
    const candidate = await derivePassword(password, account?.salt ?? '00000000000000000000000000000000', env.AUTH_PEPPER);
    if (!account || !equal(candidate, account.hash)) {
      return demo ? json({ error: 'DEMO_UNAVAILABLE' }, 503) : json({ error: 'INVALID_CREDENTIALS' }, 401);
    }
    viewer = { id: account.id, username: account.username, displayName: account.displayName };
  }

  const oldHash = await sessionHash(request, env);
  if (oldHash) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(oldHash).run();
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)')
    .bind(await digest(token), viewer.id, now + sessionLifetime).run();
  await Promise.all([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run(),
    env.DB.prepare('DELETE FROM auth_attempts WHERE window_start <= ?').bind(now - attemptWindow).run(),
  ]);
  return json({ viewer }, signup ? 201 : 200, sessionCookie(env, token, sessionLifetime));
}
