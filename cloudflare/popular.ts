import type { Post, RankedPost, Tag } from '../src/content';
import { getViewer, json, readJsonBody } from './auth';
import type { Env } from './auth';

const weekSeconds = 7 * 24 * 60 * 60;
const rankingSize = 24;

interface RankingRow {
  id: string;
  date: string;
  author: string;
  tag: Tag | null;
  publishedAt: string;
  body: string;
  likes: number;
  weeklyLikes: number;
  relayEnabled: number;
  parentId: string | null;
  originalUnavailable: number;
  viewerLiked: number;
  likedAt: number | null;
  kind: string;
  text: string;
  question: string;
  demoOnly: number;
}

async function hasDemoLikes(env: Env) {
  return env.LOCAL_AUTH === '1' && Boolean(await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'demo_post_likes'",
  ).first());
}

export async function popularPosts(request: Request, env: Env, today: string, likedOnly = false) {
  if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  const viewer = await getViewer(request, env);
  if (likedOnly && !viewer) return json({ error: 'AUTH_REQUIRED' }, 401);
  const now = Math.floor(Date.now() / 1000);
  const viewerId = viewer?.id ?? '';

  const { results: live } = await env.DB.prepare(`
    WITH weekly AS (
      SELECT post_id, COUNT(*) AS amount FROM post_likes
      WHERE liked_at >= ?1 AND liked_at <= ?2 GROUP BY post_id
    )
    SELECT p.id, p.date, p.author, p.tag, p.published_at AS publishedAt, p.body,
      p.likes + (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) AS likes,
      COALESCE(weekly.amount, 0) AS weeklyLikes, p.relay_enabled AS relayEnabled, original.id AS parentId,
      (p.parent_id IS NOT NULL AND original.id IS NULL) AS originalUnavailable,
      (mine.liked_at IS NOT NULL) AS viewerLiked, mine.liked_at AS likedAt,
      prompt.kind, prompt.text, prompt.question, 0 AS demoOnly
    FROM posts AS p
    LEFT JOIN weekly ON p.id = weekly.post_id
    LEFT JOIN post_likes AS mine ON mine.post_id = p.id AND mine.account_id = ?3
    JOIN prompt_assignments AS assignment ON assignment.date = p.date
    JOIN prompts AS prompt ON prompt.id = assignment.prompt_id
    LEFT JOIN posts AS original ON original.id = p.parent_id AND original.visibility = 'public'
      AND original.date <= ?4 AND (?3 <> '' OR original.date = ?4)
    WHERE p.visibility = 'public' AND p.date <= ?4
      AND ((?6 = 0 AND weekly.amount > 0) OR (?6 = 1 AND mine.liked_at IS NOT NULL))
    ORDER BY CASE WHEN ?6 = 1 THEN mine.liked_at ELSE weekly.amount END DESC, p.published_at, p.id
    LIMIT ?5
  `).bind(now - weekSeconds, now, viewerId, today, likedOnly ? -1 : rankingSize, Number(likedOnly)).all<RankingRow>();

  const ranked = new Map(live.map(row => [row.id, row]));
  const demo = await hasDemoLikes(env);
  if (demo) {
    const { results } = await env.DB.prepare(`
      WITH demo_dates AS (
        SELECT prompt_id, date(?1, printf('-%d days', ROW_NUMBER() OVER (ORDER BY prompt_id) - 1)) AS date
        FROM (SELECT DISTINCT prompt_id FROM demo_post_templates)
      ), reactions AS (
        SELECT post_id, account_id, liked_at FROM post_likes
        UNION ALL
        SELECT post_id, account_id, liked_at FROM demo_post_likes
      )
      SELECT template.id, COALESCE(p.date, dates.date) AS date, template.author, template.tag,
        COALESCE(p.published_at, dates.date || 'T' || template.posted_at || 'Z') AS publishedAt,
        COALESCE(p.body, template.body) AS body, template.likes + (SELECT COUNT(*) FROM reactions WHERE post_id = template.id) AS likes,
        template.likes + (SELECT COUNT(*) FROM reactions WHERE post_id = template.id AND liked_at BETWEEN ?2 AND ?3) AS weeklyLikes,
        COALESCE(p.relay_enabled, 0) AS relayEnabled,
        CASE WHEN original.visibility = 'public' OR p.id IS NULL THEN template.parent_id END AS parentId,
        (p.id IS NOT NULL AND template.parent_id IS NOT NULL AND COALESCE(original.visibility, '') <> 'public') AS originalUnavailable,
        (mine.liked_at IS NOT NULL) AS viewerLiked, mine.liked_at AS likedAt,
        prompt.kind, prompt.text, prompt.question, (p.id IS NULL) AS demoOnly
      FROM demo_post_templates AS template
      JOIN demo_dates AS dates ON dates.prompt_id = template.prompt_id
      JOIN prompts AS prompt ON prompt.id = template.prompt_id
      LEFT JOIN posts AS p ON p.id = template.id
      LEFT JOIN posts AS original ON original.id = template.parent_id
      LEFT JOIN reactions AS mine ON mine.post_id = template.id AND mine.account_id = ?4
      WHERE (p.id IS NULL OR (p.visibility = 'public' AND p.date <= ?1))
        AND (?5 = 0 OR mine.liked_at IS NOT NULL)
    `).bind(today, now - weekSeconds, now, viewerId, Number(likedOnly)).all<RankingRow>();
    for (const row of results) ranked.set(row.id, row);
  }

  const entries: RankedPost[] = [...ranked.values()]
    .sort((a, b) => (likedOnly ? (b.likedAt ?? 0) - (a.likedAt ?? 0) : b.weeklyLikes - a.weeklyLikes)
      || a.publishedAt.localeCompare(b.publishedAt) || a.id.localeCompare(b.id))
    .slice(0, likedOnly ? undefined : rankingSize)
    .map(({ weeklyLikes, likedAt, demoOnly, kind, text, question, relayEnabled, originalUnavailable, viewerLiked, ...post }) => ({
      weeklyLikes,
      demoOnly: Boolean(demoOnly),
      prompt: { date: post.date, kind, text, question },
      post: { ...post, relayEnabled: Boolean(relayEnabled), originalUnavailable: Boolean(originalUnavailable), viewerLiked: Boolean(viewerLiked) },
    }));
  return json({ entries, demo });
}

export async function changePostLike(request: Request, env: Env, today: string) {
  if (request.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  if (request.headers.get('x-websso-request') !== '1') return json({ error: 'FORBIDDEN' }, 403);
  const viewer = await getViewer(request, env);
  if (!viewer) return json({ error: 'AUTH_REQUIRED' }, 401);
  const data = await readJsonBody(request, 4096);
  if (typeof data?.postId !== 'string' || !/^[a-z0-9-]{1,64}$/.test(data.postId) || typeof data.liked !== 'boolean') {
    return json({ error: 'INVALID_INPUT' }, 400);
  }

  const { postId, liked } = data;
  const now = Math.floor(Date.now() / 1000);
  const demo = await hasDemoLikes(env);
  if (demo) {
    if (liked) {
      await env.DB.prepare(`
        INSERT INTO demo_post_likes (post_id, account_id, liked_at)
        SELECT id, ?2, ?3 FROM demo_post_templates AS template
        WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM posts WHERE id = template.id)
        ON CONFLICT(post_id, account_id) DO NOTHING
      `).bind(postId, viewer.id, now).run();
    } else {
      await env.DB.prepare('DELETE FROM demo_post_likes WHERE post_id = ? AND account_id = ?').bind(postId, viewer.id).run();
    }
  }
  if (liked) {
    await env.DB.prepare(`
      INSERT INTO post_likes (post_id, account_id, liked_at)
      SELECT id, ?2, ?3 FROM posts WHERE id = ?1 AND visibility = 'public' AND date <= ?4
      ON CONFLICT(post_id, account_id) DO NOTHING
    `).bind(postId, viewer.id, now, today).run();
  } else {
    await env.DB.prepare('DELETE FROM post_likes WHERE post_id = ? AND account_id = ?').bind(postId, viewer.id).run();
  }
  const result = await env.DB.prepare(`
    SELECT likes + (SELECT COUNT(*) FROM post_likes WHERE post_id = posts.id) AS likes,
      EXISTS (SELECT 1 FROM post_likes WHERE post_id = posts.id AND account_id = ?2) AS viewerLiked
    FROM posts WHERE id = ?1 AND visibility = 'public' AND date <= ?3
    ${demo ? `
      UNION ALL
      SELECT likes + (SELECT COUNT(*) FROM demo_post_likes WHERE post_id = template.id) AS likes,
        EXISTS (SELECT 1 FROM demo_post_likes WHERE post_id = template.id AND account_id = ?2) AS viewerLiked
      FROM demo_post_templates AS template WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM posts WHERE id = template.id)
    ` : ''}
  `).bind(postId, viewer.id, today).first<{ likes: Post['likes']; viewerLiked: number }>();
  return result ? json({ likes: result.likes, viewerLiked: Boolean(result.viewerLiked) }) : json({ error: 'NOT_FOUND' }, 404);
}
