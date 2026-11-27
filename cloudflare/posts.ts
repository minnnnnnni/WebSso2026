import { countCharacters, postCharacterLimit } from '../src/character-count';
import { manuscriptBody, manuscriptLength, normalizeText, speakerNameLimit } from '../src/manuscript';
import type { ManuscriptBlock } from '../src/manuscript';
import type { Post } from '../src/content';
import { getViewer, json, readJsonBody } from './auth';
import type { Env } from './auth';

const postColumns = `id, date, prompt_id AS promptId, author, tag, published_at AS publishedAt,
  body, likes, parent_id AS parentId`;
const identifier = /^[a-z0-9-]{1,64}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function readBlocks(value: unknown): ManuscriptBlock[] | null {
  if (!Array.isArray(value) || !value.length) return null;
  const blocks: ManuscriptBlock[] = [];
  for (const block of value) {
    if (typeof block?.text !== 'string') return null;
    const text = normalizeText(block.text);
    if (block.kind === 'paragraph') blocks.push({ kind: 'paragraph', text });
    else if (block.kind === 'dialogue' && typeof block.speakerName === 'string') {
      const speakerName = normalizeText(block.speakerName).trim();
      if (!speakerName || speakerName.length > speakerNameLimit || speakerName.includes('\n')) return null;
      blocks.push({ kind: 'dialogue', text, speakerName });
    } else return null;
  }
  return blocks;
}

function readPostContent(data: Awaited<ReturnType<typeof readJsonBody>>) {
  const blocks = data?.blocks === undefined ? null : readBlocks(data.blocks);
  const body = blocks ? manuscriptBody(blocks) : data?.body;
  const tag = data?.tag;
  if (tag !== 'fiction' && tag !== 'daily') return { error: 'TAG_REQUIRED' } as const;
  if (typeof body !== 'string' || (data?.blocks !== undefined && !blocks)) return { error: 'INVALID_INPUT' } as const;
  if (!body.trim()) return { error: 'EMPTY_POST' } as const;
  if ((blocks ? manuscriptLength(blocks) : countCharacters(body)) > postCharacterLimit) return { error: 'POST_TOO_LONG' } as const;
  return { body, tag, blocksJson: blocks ? JSON.stringify(blocks) : '' };
}

export async function publishPost(request: Request, env: Env, today: string) {
  if (request.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  if (request.headers.get('x-websso-request') !== '1') return json({ error: 'FORBIDDEN' }, 403);
  const viewer = await getViewer(request, env);
  if (!viewer) return json({ error: 'AUTH_REQUIRED' }, 401);

  const data = await readJsonBody(request, 128 * 1024);
  const date = data?.date;
  const promptId = data?.promptId;
  const parentId = data?.parentId;
  const key = data?.publicationKey;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today
    || (promptId !== undefined && (typeof promptId !== 'string' || !promptId))
    || typeof key !== 'string' || !uuid.test(key)
    || (parentId !== null && (typeof parentId !== 'string' || !identifier.test(parentId)))) {
    return json({ error: 'INVALID_INPUT' }, 400);
  }
  const content = readPostContent(data);
  if (content.error) return json({ error: content.error }, 400);

  type Published = Omit<Post, 'relayEnabled'>;
  const id = crypto.randomUUID();
  const published = await env.DB.prepare(`
    INSERT INTO posts (id, date, author, tag, published_at, body, parent_id, author_id, publication_key, blocks_json, prompt_id)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, NULLIF(?7, ''), ?8, ?9, NULLIF(?10, ''), assignment.prompt_id
    FROM prompt_assignments AS assignment
    WHERE assignment.date = ?2 AND (?11 = '' OR assignment.prompt_id = ?11)
      AND (?7 = '' OR EXISTS (
        SELECT 1 FROM posts
        WHERE id = ?7 AND prompt_id = assignment.prompt_id AND visibility = 'public'
          AND tag = 'fiction' AND relay_enabled = 1 AND parent_id IS NULL
          AND (author_id IS NULL OR author_id <> ?8)
      ))
    ON CONFLICT(author_id, publication_key) DO NOTHING
    RETURNING ${postColumns}
  `).bind(id, date, viewer.displayName, content.tag, new Date().toISOString(), content.body, parentId ?? '', viewer.id, key, content.blocksJson, promptId ?? '')
    .first<Published>();
  if (published) return json({ post: { ...published, relayEnabled: false, viewerOwns: true } }, 201);

  const existing = await env.DB.prepare(`
    SELECT ${postColumns}, visibility FROM posts WHERE author_id = ? AND publication_key = ?
  `).bind(viewer.id, key).first<Published & { visibility: string }>();
  if (existing) {
    const { visibility, ...post } = existing;
    if (visibility !== 'public') return json({ error: 'POST_UNAVAILABLE' }, 409);
    if (post.date !== date || (promptId && post.promptId !== promptId)) return json({ error: 'PROMPT_UNAVAILABLE' }, 409);
    return json({ post: { ...post, relayEnabled: false, viewerOwns: true } });
  }
  return json({ error: parentId ? 'RELAY_UNAVAILABLE' : 'PROMPT_UNAVAILABLE' }, 409);
}

export async function managePost(request: Request, env: Env, id: string) {
  if (!['GET', 'PATCH', 'DELETE'].includes(request.method)) return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  if (request.method !== 'GET' && request.headers.get('x-websso-request') !== '1') {
    return json({ error: 'FORBIDDEN' }, 403);
  }
  const viewer = await getViewer(request, env);
  if (!viewer) return json({ error: 'AUTH_REQUIRED' }, 401);
  const notFound = () => json({ error: 'POST_UNAVAILABLE' }, 404);

  if (request.method === 'GET') {
    const post = await env.DB.prepare(`
      SELECT body, tag, blocks_json AS blocksJson FROM posts
      WHERE id = ? AND author_id = ? AND visibility = 'public'
    `).bind(id, viewer.id).first<{ body: string; tag: Post['tag']; blocksJson: string | null }>();
    if (!post) return notFound();
    let blocks: ManuscriptBlock[] | null = null;
    if (post.blocksJson) {
      try { blocks = readBlocks(JSON.parse(post.blocksJson)); } catch { /* Legacy body is available. */ }
    }
    return json({ body: post.body, tag: post.tag, blocks });
  }
  if (request.method === 'DELETE') {
    const removed = await env.DB.prepare(`
      UPDATE posts SET visibility = 'withdrawn'
      WHERE id = ? AND author_id = ? AND visibility IN ('public', 'withdrawn')
      RETURNING id
    `).bind(id, viewer.id).first<{ id: string }>();
    return removed ? json(removed) : notFound();
  }

  const content = readPostContent(await readJsonBody(request, 128 * 1024));
  if (content.error) return json({ error: content.error }, 400);
  const edited = await env.DB.prepare(`
    UPDATE posts SET body = ?1, tag = ?2, blocks_json = NULLIF(?3, ''),
      relay_enabled = CASE WHEN ?2 = 'fiction' THEN relay_enabled ELSE 0 END
    WHERE id = ?4 AND author_id = ?5 AND visibility = 'public'
    RETURNING id
  `).bind(content.body, content.tag, content.blocksJson, id, viewer.id).first<{ id: string }>();
  return edited ? json(edited) : notFound();
}
