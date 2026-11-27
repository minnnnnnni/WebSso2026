import type { Library, Post } from '../src/content';
import { getViewer, handleAuth, isTrustedProxy, json } from './auth';
import type { Env } from './auth';
import { managePost, publishPost } from './posts';
import { changePostLike, popularPosts } from './popular';

const dayInKorea = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!isTrustedProxy(request, env)) return json({ error: 'FORBIDDEN' }, 403);
    const path = new URL(request.url).pathname;
    const auth = /^\/api\/v1\/(signup|login|logout|session)$/.exec(path);
    const memberPost = /^\/api\/v1\/posts\/([a-z0-9-]{1,64})$/.exec(path);

    const today = dayInKorea.format(new Date());
    try {
      if (auth) return await handleAuth(request, env, auth[1]);
      if (memberPost) return await managePost(request, env, memberPost[1]);
      if (path === '/api/v1/posts') return await publishPost(request, env, today);
      if (path === '/api/v1/popular') return await popularPosts(request, env, today);
      if (path === '/api/v1/liked') return await popularPosts(request, env, today, true);
      if (path === '/api/v1/likes') return await changePostLike(request, env, today);
      if (path !== '/api/v1/library') return json({ error: 'NOT_FOUND' }, 404);
      if (request.method !== 'GET') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);

      const viewer = await getViewer(request, env);
      await env.DB.prepare(`
        INSERT OR IGNORE INTO prompt_assignments (date, prompt_id)
        SELECT ?1, prompts.id
        FROM prompts
        WHERE approved = 1
          AND NOT EXISTS (SELECT 1 FROM prompt_assignments WHERE date = ?1)
          AND NOT EXISTS (SELECT 1 FROM prompt_assignments WHERE prompt_id = prompts.id)
        ORDER BY RANDOM()
        LIMIT 1
      `).bind(today).run();

      const [featureDay, featureId] = env.HOME_FEATURE?.split('/') ?? [];
      const feature = featureDay === today && featureId
        ? await env.DB.prepare(`
            SELECT assignments.date FROM prompt_assignments AS assignments
            JOIN prompts ON prompts.id = assignments.prompt_id
            WHERE prompts.id = ? AND prompts.approved = 1 AND assignments.date <= ?
          `).bind(featureId, today).first<{ date: string }>()
        : null;
      const homePromptDate = feature?.date ?? today;

      const [prompts, posts] = await Promise.all([
        env.DB.prepare(`
          SELECT assignments.date, prompts.id, prompts.kind, prompts.text, prompts.question
          FROM prompt_assignments AS assignments
          JOIN prompts ON prompts.id = assignments.prompt_id
          WHERE assignments.date <= ?1 AND (?2 = 1 OR assignments.date IN (?1, ?3))
          ORDER BY assignments.date DESC
        `).bind(today, Number(Boolean(viewer)), homePromptDate).all<Library['prompts'][number]>(),
        env.DB.prepare(`
          SELECT post.id, post.date, post.prompt_id AS promptId, post.author, post.tag, post.published_at AS publishedAt,
                 post.body, post.likes + (SELECT COUNT(*) FROM post_likes WHERE post_id = post.id) AS likes,
                 EXISTS (SELECT 1 FROM post_likes WHERE post_id = post.id AND account_id = ?3) AS viewerLiked,
                 COALESCE(post.author_id = NULLIF(?3, ''), 0) AS viewerOwns,
                 post.relay_enabled AS relayEnabled, original.id AS parentId,
                 (post.parent_id IS NOT NULL AND original.id IS NULL) AS originalUnavailable
          FROM posts AS post
          LEFT JOIN posts AS original
            ON original.id = post.parent_id AND original.visibility = 'public'
            AND original.date <= ?1 AND (?2 = 1 OR original.date IN (?1, ?4))
          WHERE post.visibility = 'public' AND post.date <= ?1 AND (?2 = 1 OR post.date IN (?1, ?4))
          ORDER BY post.published_at DESC, post.id ASC
        `).bind(today, Number(Boolean(viewer)), viewer?.id ?? '', homePromptDate).all<Omit<Post, 'relayEnabled' | 'originalUnavailable' | 'viewerLiked' | 'viewerOwns'> & {
          viewerLiked: number;
          viewerOwns: number;
          relayEnabled: number;
          originalUnavailable: number;
        }>(),
      ]);

      const library: Library = {
        today,
        homePromptDate,
        prompts: prompts.results,
        posts: posts.results.map(post => ({
          ...post,
          relayEnabled: post.relayEnabled === 1,
          originalUnavailable: post.originalUnavailable === 1,
          viewerLiked: post.viewerLiked === 1,
          viewerOwns: post.viewerOwns === 1,
        })),
      };
      return json({ ...library, viewer });
    } catch (error) {
      console.error('WebSso API request failed', path, error instanceof Error ? error.name : '');
      return json({ error: 'SERVICE_UNAVAILABLE' }, 503);
    }
  },
};
