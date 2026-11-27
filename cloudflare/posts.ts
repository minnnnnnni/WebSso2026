import { countCharacters, postCharacterLimit } from '../src/character-count';
import { manuscriptBody, manuscriptLength, normalizeText, speakerNameLimit } from '../src/manuscript';
import type { ManuscriptBlock } from '../src/manuscript';
import type { Post } from '../src/content';
import { getViewer, json, readJsonBody } from './auth';
import type { Env } from './auth';

const postColumns = `id, date, author, tag, published_at AS publishedAt,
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

export async function publishPost(request: Request, env: Env, today: string) {
  if (request.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  if (request.headers.get('x-websso-request') !== '1') return json({ error: 'FORBIDDEN' }, 403);
  const viewer = await getViewer(request, env);
  if (!viewer) return json({ error: 'AUTH_REQUIRED' }, 401);

  const data = await readJsonBody(request, 128 * 1024);
  const date = data?.date;
  const blocks = data?.blocks === undefined ? null : readBlocks(data.blocks);
  const body = blocks ? manuscriptBody(blocks) : data?.body;
  const tag = data?.tag;
  const parentId = data?.parentId;
  const key = data?.publicationKey;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today
    || typeof body !== 'string' || (data?.blocks !== undefined && !blocks) || typeof key !== 'string' || !uuid.test(key)
    || (tag !== null && tag !== 'fiction' && tag !== 'daily')
    || (parentId !== null && (typeof parentId !== 'string' || !identifier.test(parentId)))) {
    return json({ error: 'INVALID_INPUT' }, 400);
  }
  if (!body.trim()) return json({ error: 'EMPTY_POST' }, 400);
  if ((blocks ? manuscriptLength(blocks) : countCharacters(body)) > postCharacterLimit) {
    return json({ error: 'POST_TOO_LONG' }, 400);
  }

  type Published = Omit<Post, 'relayEnabled'>;
  const id = crypto.randomUUID();
  const published = await env.DB.prepare(`
    INSERT INTO posts (id, date, author, tag, published_at, body, parent_id, author_id, publication_key, blocks_json)
    SELECT ?1, ?2, ?3, NULLIF(?4, ''), ?5, ?6, NULLIF(?7, ''), ?8, ?9, NULLIF(?10, '')
    WHERE EXISTS (SELECT 1 FROM prompt_assignments WHERE date = ?2)
      AND (?7 = '' OR EXISTS (
        SELECT 1 FROM posts
        WHERE id = ?7 AND date = ?2 AND visibility = 'public'
          AND tag = 'fiction' AND relay_enabled = 1 AND parent_id IS NULL
          AND (author_id IS NULL OR author_id <> ?8)
      ))
    ON CONFLICT(author_id, publication_key) DO NOTHING
    RETURNING ${postColumns}
  `).bind(id, date, viewer.displayName, tag ?? '', new Date().toISOString(), body, parentId ?? '', viewer.id, key, blocks ? JSON.stringify(blocks) : '')
    .first<Published>();
  if (published) return json({ post: { ...published, relayEnabled: false, viewerOwns: true } }, 201);

  const existing = await env.DB.prepare(`
    SELECT ${postColumns}, visibility FROM posts WHERE author_id = ? AND publication_key = ?
  `).bind(viewer.id, key).first<Published & { visibility: string }>();
  if (existing) {
    const { visibility, ...post } = existing;
    if (visibility !== 'public') return json({ error: 'POST_UNAVAILABLE' }, 409);
    return json({ post: { ...post, relayEnabled: false, viewerOwns: true } });
  }
  return json({ error: parentId ? 'RELAY_UNAVAILABLE' : 'PROMPT_UNAVAILABLE' }, 409);
}
