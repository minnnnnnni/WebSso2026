import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const sqlite = await import('node:sqlite').catch(() => null);

test('posts retain their prompt and only their author can edit or withdraw them', { skip: !sqlite && 'Requires Node with node:sqlite' }, async () => {
  const db = new sqlite.DatabaseSync(':memory:');
  const migrations = new URL('../cloudflare/migrations/', import.meta.url);
  for (const name of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    if (name.startsWith('0006')) {
      db.exec(`
        INSERT INTO prompts VALUES ('sunset', '첫 문장', '노을', '?', 1), ('other', '키워드', '막차', '?', 1);
        INSERT INTO prompt_assignments VALUES ('2020-01-01', 'sunset'), ('2020-01-02', 'other');
        INSERT INTO posts (id, date, author, published_at, body, author_id)
        VALUES ('legacy', '2020-01-01', '작가', '2020-01-01T00:00:00Z', '이전 글', NULL);
      `);
    }
    db.exec(readFileSync(new URL(name, migrations), 'utf8'));
  }
  db.exec(`
    INSERT INTO accounts VALUES ('owner', 'owner', '작가', '', ''), ('other', 'other', '독자', '', '');
    INSERT INTO posts (id, date, author, tag, published_at, body, relay_enabled, author_id)
    VALUES ('original', '2020-01-01', '작가', 'fiction', '2020-01-01T00:00:00Z', '원작', 1, 'owner');
  `);
  for (const [id, token] of [['owner', 'a'.repeat(64)], ['other', 'b'.repeat(64)]]) {
    db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(createHash('sha256').update(token).digest('hex'), id, 4_000_000_000);
  }
  const { outputFiles: [module] } = await build({
    entryPoints: [fileURLToPath(new URL('../cloudflare/worker.ts', import.meta.url))],
    bundle: true,
    write: false,
    format: 'esm',
  });
  const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(module.contents).toString('base64')}`);
  const env = {
    API_PROXY_SECRET: 'test-proxy',
    AUTH_PEPPER: 'test-auth-pepper',
    DB: { prepare(sql) {
      const statement = db.prepare(sql);
      return { bind(...values) {
        const numbered = Array.from(sql.matchAll(/\?(\d+)/g), match => match[1]);
        const bindings = numbered.length
          ? [Object.fromEntries(numbered.map(index => [`?${index}`, values[Number(index) - 1]]))]
          : values;
        return {
          run: async () => statement.run(...bindings),
          first: async () => statement.get(...bindings) ?? null,
          all: async () => ({ results: statement.all(...bindings) }),
        };
      } };
    } },
  };
  function request(path, method = 'GET', body, account) {
    const headers = { 'x-websso-proxy': 'test-proxy', 'x-websso-request': '1', 'content-type': 'application/json' };
    if (account) headers.cookie = `__Host-websso_session=${account.repeat(64)}`;
    return worker.fetch(new Request(`https://example.test/api/v1/${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    }), env);
  }
  const demoCredentials = { username: 'demo', password: 'test-demo-password', displayName: '데모 작가' };
  assert.equal((await request('signup', 'POST', demoCredentials)).status, 201);
  assert.equal((await request('login', 'POST', { demo: true })).status, 503);
  env.DEMO_LOGIN_PASSWORD = demoCredentials.password;
  const demoLogin = await request('login', 'POST', { demo: true, username: 'owner' });
  assert.equal(demoLogin.status, 200);
  assert.equal((await demoLogin.json()).viewer.username, 'demo');
  assert.match(demoLogin.headers.get('set-cookie'), /__Host-websso_session=[0-9a-f]{64};/);
  assert.equal((await request('login', 'POST', demoCredentials)).status, 200);

  const blocks = [{ kind: 'dialogue', text: '노을이 졌다.', speakerName: '하늘' }];
  const form = {
    date: '2020-01-01', promptId: 'sunset', blocks, tag: 'fiction', parentId: null,
    publicationKey: '11111111-1111-1111-1111-111111111111',
  };
  const missingTag = await request('posts', 'POST', { ...form, tag: null }, 'a');
  assert.equal(missingTag.status, 400);
  assert.equal((await missingTag.json()).error, 'TAG_REQUIRED');
  assert.equal((await request('posts', 'POST', { ...form, promptId: 'other' }, 'a')).status, 409);
  const created = await request('posts', 'POST', form, 'a');
  assert.equal(created.status, 201);
  const { post } = await created.json();
  assert.equal(post.promptId, 'sunset');
  const path = `posts/${post.id}`;
  assert.equal((await request(path)).status, 401);
  assert.equal((await request(path, 'GET', undefined, 'b')).status, 404);
  assert.equal((await request(path, 'PATCH', { blocks, tag: 'daily' }, 'b')).status, 404);
  assert.equal((await request(path, 'DELETE', undefined, 'b')).status, 404);
  const updated = [{ ...blocks[0], text: '노을이 번쩍였다.' }];
  assert.equal((await request(path, 'PATCH', { blocks: updated, tag: 'daily' }, 'a')).status, 200);
  assert.deepEqual((await (await request(path, 'GET', undefined, 'a')).json()).blocks, updated);

  const related = await request('posts', 'POST', {
    ...form, parentId: 'original', publicationKey: '22222222-2222-2222-2222-222222222222',
  }, 'b');
  assert.equal(related.status, 201);
  const { post: relay } = await related.json();
  assert.equal((await request('posts/original', 'DELETE', undefined, 'a')).status, 200);
  assert.equal((await request('posts/original', 'DELETE', undefined, 'a')).status, 200);
  const library = await (await request('library', 'GET', undefined, 'a')).json();
  assert.ok(library.posts.some(item => item.id === 'legacy' && item.promptId === 'sunset' && item.tag === null));
  assert.ok(library.posts.some(item => item.id === post.id && item.promptId === 'sunset' && item.publishedAt === post.publishedAt && item.tag === 'daily'));
  assert.ok(library.posts.some(item => item.id === relay.id && item.originalUnavailable));
  assert.ok(library.posts.every(item => item.id !== 'original'));
  db.close();
});
