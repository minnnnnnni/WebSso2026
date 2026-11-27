import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { changePublishedPost, changeSession, displayDate, loadLibrary, loadRanking, publishDraft, readPublishedPost, savePostLike, tags } from './content';
import { postCharacterLimit } from './character-count';
import { BlockEditor, newDraftBlock, publicBlocks } from './block-editor';
import { manuscriptBody, manuscriptLength } from './manuscript';
import type { Library, LibraryResponse, LikeState, Post, Prompt, Ranking, RankedPost, Tag } from './content';
import { AccountForm, loginLink, MyPage, nextPage } from './account';
import { finishDraft, readDraft, saveDraft } from './drafts';
import type { Draft } from './drafts';
import './style.css';

const postUrl = (post: Post) => `/posts/${post.id}`;
const editUrl = (post: Post) => `${postUrl(post)}/edit`;
const promptUrl = (prompt: Prompt) => `/prompts/${prompt.date}`;
const draftUrl = (prompt: Prompt, original?: Post) => `/write/${prompt.date}${original ? `~${original.id}` : ''}`;
const number = new Intl.NumberFormat('ko-KR');
const publishedDate = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });
const limit = postCharacterLimit;
const backLinks = {
  popular: { href: '/popular', label: '← 인기 웹쏘' },
  liked: { href: '/mypage', label: '← 좋아요한 글' },
  mine: { href: '/mypage', label: '← 내가 쓴 글' },
};
type PostSource = keyof typeof backLinks;

function PostCards({ posts, ranked, from }: { posts: Post[]; ranked?: RankedPost[]; from?: PostSource }) {
  if (posts.length === 0) return <p className="empty">아직 이곳에 올라온 글이 없어요.</p>;
  const List = ranked ? 'ol' : 'ul';
  return (
    <List className="post-list">
      {posts.map((post, index) => (
        <li key={post.id} className="post-card">
          <div className="post-meta">
            {ranked && <span className={index < 3 ? 'rank-badge rank-badge-featured' : 'rank-badge'}>{index + 1}위</span>}
            <span className="avatar" aria-hidden="true">{Array.from(post.author)[0]}</span>
            <strong>{post.author}</strong>
            <time dateTime={post.publishedAt}>{publishedDate.format(new Date(post.publishedAt))}</time>
            {post.tag && <span className="tag">{tags[post.tag]}</span>}
          </div>
          {ranked && <p className="rank-prompt">{ranked[index].prompt.text}</p>}
          <a className="excerpt" href={postUrl(post) + (from ? `?from=${from}` : '')} aria-label={`${post.author}의 글 읽기: ${post.body.slice(0, 45)}`}>{post.body}</a>
          <div className="card-end">
            <span className="likes"><span aria-hidden="true">♡</span> {ranked ? '주간 좋아요' : '좋아요'} {number.format(ranked?.[index].weeklyLikes ?? post.likes)}</span>
            {(post.parentId || post.originalUnavailable) && <span className="relay-tag">이어서 쓴 이야기</span>}
            <a className="text-link" href={postUrl(post) + (from ? `?from=${from}` : '')} aria-label={`${post.author}의 글 읽기`}>읽기 <span aria-hidden="true">↗</span></a>
          </div>
        </li>
      ))}
    </List>
  );
}

function Feed({ posts }: { posts: Post[] }) {
  const [tag, setTag] = useState<Tag | 'all'>('all');
  const [sort, setSort] = useState<'latest' | 'likes'>('latest');
  const ordered = posts.filter(post => tag === 'all' || post.tag === tag).sort((a, b) => (
    sort === 'likes'
      ? b.likes - a.likes || a.publishedAt.localeCompare(b.publishedAt) || a.id.localeCompare(b.id)
      : b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id)
  ));
  return (
    <section className="feed" aria-labelledby="feed-title">
      <div className="section-title">
        <h2 id="feed-title">같은 글감, 다른 이야기</h2>
        <label className="sort">정렬 <select value={sort} onChange={event => setSort(event.target.value === 'likes' ? 'likes' : 'latest')}><option value="latest">최신순</option><option value="likes">좋아요순</option></select></label>
      </div>
      <div className="filters" aria-label="글 태그 필터">
        <button type="button" aria-pressed={tag === 'all'} onClick={() => setTag('all')}>전체</button>
        {(Object.keys(tags) as Tag[]).map(key => <button type="button" key={key} aria-pressed={tag === key} onClick={() => setTag(key)}>{tags[key]}</button>)}
      </div>
      <PostCards posts={ordered} />
    </section>
  );
}

function PromptPage({ prompt, today, posts, headingDate = prompt.date }: { prompt: Prompt; today: boolean; posts: Post[]; headingDate?: string }) {
  return <>
    {!today && <a className="text-link archive-back" href="/prompts">← 글감 보관함으로</a>}
    <section className="prompt">
      <div className="eyebrow"><span>{today ? '오늘의 글감' : '지난 글감'}</span><time dateTime={headingDate}>{displayDate(headingDate)}</time></div>
      <span className="kind">{prompt.kind}</span>
      <h1>{prompt.text}</h1>
      <p>{prompt.question}</p>
      <div className="actions">
        <a className="button primary" href={draftUrl(prompt)}>이 글감으로 쓰기 <span aria-hidden="true">↗</span></a>
        <a className="text-link" href="/prompts">글감 보관함 <span aria-hidden="true">→</span></a>
      </div>
    </section>
    <Feed key={prompt.date} posts={posts} />
  </>;
}

function Archive({ library }: { library: Library }) {
  const prompts = library.prompts.filter(prompt => prompt.date < library.today);
  return <>
    <header className="page-title"><h1>글감 보관함</h1><p>날짜별로 지난 글감과 참여작을 둘러보고, 마음에 드는 글감으로 새 글을 쓸 수 있어요.</p></header>
    {prompts.length ? <ul className="archive">{prompts.map(prompt => (
      <li className="post-card" key={prompt.date}>
        <div className="eyebrow"><time dateTime={prompt.date}>{displayDate(prompt.date)}</time><span>{prompt.kind}</span></div>
        <h2><a href={promptUrl(prompt)}>{prompt.text}</a></h2>
        <div className="actions"><a className="text-link" href={promptUrl(prompt)}>참여작 읽기 →</a><a className="button" href={draftUrl(prompt)}>이 글감으로 쓰기</a></div>
      </li>
    ))}</ul> : <p className="empty">아직 지난 글감이 없어요.</p>}
  </>;
}

interface Reactions {
  onLoginRequired(): void;
  onLikeChanged(id: string, state: LikeState): void;
  onPostChanged(to: string): void;
}

function LikeButton({ post, onLoginRequired, onLikeChanged }: { post: Post } & Reactions) {
  const [reaction, setReaction] = useState<LikeState>({ likes: post.likes, viewerLiked: Boolean(post.viewerLiked) });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function toggle() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const updated = await savePostLike(post.id, !reaction.viewerLiked);
      if (!updated) {
        onLoginRequired();
        return;
      }
      setReaction(updated);
      onLikeChanged(post.id, updated);
    } catch {
      setError('좋아요를 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setPending(false);
    }
  }
  return <>
    <button className="button like-button" type="button" onClick={toggle} disabled={pending} aria-pressed={reaction.viewerLiked}>
      <span aria-hidden="true">{reaction.viewerLiked ? '♥' : '♡'}</span> 좋아요 {number.format(reaction.likes)}
    </button>
    {error && <p className="over-limit" role="alert">{error}</p>}
  </>;
}

function Detail({ post, prompt, posts, from, demoOnly, ...reactions }: {
  post: Post; prompt: Prompt; posts: Post[]; from?: PostSource; demoOnly?: boolean;
} & Reactions) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const original = posts.find(candidate => candidate.id === post.parentId);
  const relays = posts.filter(candidate => candidate.parentId === post.id);
  const otherPosts = posts.filter(candidate => candidate.id !== post.id && candidate.parentId !== post.id && candidate.id !== original?.id);
  const back = from ? backLinks[from] : { href: promptUrl(prompt), label: '← 같은 글감의 글' };
  async function remove() {
    if (deleting || !window.confirm('이 글을 삭제할까요? 삭제하면 공개 목록에서 내려가요.')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      if (await changePublishedPost(post.id)) reactions.onPostChanged('/mypage');
      else reactions.onLoginRequired();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : '글을 삭제하지 못했어요.');
    } finally {
      setDeleting(false);
    }
  }
  return <div className="reading">
    <a className="text-link" href={back.href}>{back.label}</a>
    <article>
      <header className="page-title">
        <div className="eyebrow"><span>{prompt.kind}</span><time dateTime={prompt.date}>{displayDate(prompt.date)}</time></div>
        <h1>{prompt.text}</h1>
        <div className="post-meta"><span className="avatar" aria-hidden="true">{Array.from(post.author)[0]}</span><strong>{post.author}</strong>{post.tag && <span className="tag">{tags[post.tag]}</span>}</div>
      </header>
      {(post.parentId || post.originalUnavailable) && <p className="relay-context">{original ? <a className="text-link" href={postUrl(original)}>원작 읽기 · {original.author}</a> : '원작을 볼 수 없음'}</p>}
      <p className="manuscript">{post.body}</p>
      <div className="actions reading-actions">
        <LikeButton post={post} {...reactions} />
        {post.viewerOwns && <>
          <a className="button" href={editUrl(post)}>수정하기</a>
          <button className="button" type="button" onClick={remove} disabled={deleting}>{deleting ? '삭제 중…' : '삭제하기'}</button>
        </>}
        {!demoOnly && canRelay(post) && <a className="button" href={draftUrl(prompt, post)}>이어서 쓰기 ↗</a>}
      </div>
      {deleteError && <p className="over-limit" role="alert">{deleteError}</p>}
    </article>
    {relays.length > 0 && <section className="reading-section"><h2>이어서 쓴 이야기</h2><PostCards posts={relays} /></section>}
    <section className="reading-section"><h2>같은 글감의 다른 글</h2><PostCards posts={otherPosts} /></section>
  </div>;
}

function usePostCollection(source: 'popular' | 'liked') {
  const [ranking, setRanking] = useState<Ranking>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadRanking(controller.signal, source).then(result => {
      if (!controller.signal.aborted) setRanking(result);
    }, () => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt, source]);
  function retry() {
    setFailed(false);
    setAttempt(value => value + 1);
  }
  return { ranking, failed, retry };
}

function LikedPosts() {
  const { ranking, failed, retry } = usePostCollection('liked');
  return <section className="reading liked-posts reading-section" aria-labelledby="liked-title">
    <h2 id="liked-title">좋아요한 글</h2>
    {failed ? <><p role="alert">좋아요한 글을 불러오지 못했어요.</p><button className="button" type="button" onClick={retry}>다시 시도</button></>
      : !ranking ? <p role="status">좋아요한 글을 불러오는 중이에요.</p>
      : ranking.entries.length ? <PostCards posts={ranking.entries.map(entry => entry.post)} from="liked" />
      : <p className="empty">아직 좋아요한 글이 없어요.</p>}
  </section>;
}

function MyPosts({ posts }: { posts: Post[] }) {
  const authored = posts.filter(post => post.viewerOwns)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  return <section className="reading profile-posts reading-section" aria-labelledby="my-posts-title">
    <h2 id="my-posts-title">내가 쓴 글</h2>
    {authored.length ? <PostCards posts={authored} from="mine" />
      : <p className="empty">아직 게시한 글이 없어요.</p>}
  </section>;
}

function Popular({ postId, source = 'popular', ...reactions }: {
  postId?: string; source?: 'popular' | 'liked';
} & Reactions) {
  const { ranking, failed, retry } = usePostCollection(source);
  if (failed) return <div className="page-title"><h1>인기 글을 불러오지 못했어요.</h1>
    <button className="button" type="button" onClick={retry}>다시 시도</button>
  </div>;
  if (!ranking) return <p role="status">인기 글을 불러오는 중이에요.</p>;
  if (postId) {
    const entry = ranking.entries.find(item => item.post.id === postId);
    if (!entry && source === 'liked') return <Popular postId={postId} {...reactions} />;
    if (!entry) return <Missing />;
    const related = ranking.entries.filter(item => item.prompt.id === entry.prompt.id);
    return <Detail post={entry.post} prompt={entry.prompt} posts={related.map(item => item.post)} from={source} demoOnly={entry.demoOnly} {...reactions} />;
  }
  return <>
    <header className="page-title">
      <h1>인기 웹쏘</h1>
      <p>최근 7일 동안 좋아요를 많이 받은 이야기예요.</p>
      {ranking.demo && <p className="eyebrow">데모 글의 예시 좋아요가 집계에 포함돼요.</p>}
    </header>
    {ranking.entries.length ? <PostCards posts={ranking.entries.map(entry => entry.post)} ranked={ranking.entries} from="popular" />
      : <p className="empty">최근 7일 동안 좋아요를 받은 글이 아직 없어요.</p>}
  </>;
}

function Editor({ id, prompt, original, editing, relayRequested = false, onLoginRequired, onPublished, onPostChanged }: {
  id: string; prompt: Prompt; original?: Post; editing?: Post; relayRequested?: boolean;
  onLoginRequired(): void;
  onPublished(post: Post): void;
  onPostChanged(to: string): void;
}) {
  const [draft, setDraft] = useState<Draft>(() => ({ body: '', tag: null, blocks: [newDraftBlock()], speakers: [] }));
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('초안을 불러오는 중');
  const [preview, setPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [tagError, setTagError] = useState(false);
  const publishingNow = useRef(false);
  const latestSave = useRef(0);
  const previewButton = useRef<HTMLButtonElement>(null);
  const tagSelect = useRef<HTMLSelectElement>(null);
  const blocks = draft.blocks ?? [];
  const speakers = draft.speakers ?? [];
  const count = manuscriptLength(blocks);
  const overLimit = count > limit;

  useEffect(() => {
    if (editing) {
      const controller = new AbortController();
      void readPublishedPost(editing.id, controller.signal).then(post => {
        if (controller.signal.aborted) return;
        const speakers: NonNullable<Draft['speakers']> = [];
        const blocks = post.blocks?.map(block => {
          if (block.kind === 'paragraph') return newDraftBlock(block.text);
          let speaker = speakers.find(item => item.name === block.speakerName);
          if (!speaker) {
            speaker = { id: crypto.randomUUID(), name: block.speakerName, pinned: false, lastUsed: 0 };
            speakers.push(speaker);
          }
          return newDraftBlock(block.text, speaker.id);
        }) ?? [newDraftBlock(post.body)];
        setDraft({ body: post.body, tag: post.tag, blocks, speakers });
        setStatus('변경사항은 저장할 때 반영돼요.');
        setReady(true);
      }, error => {
        if (!controller.signal.aborted) setStatus(error.message);
      });
      return () => controller.abort();
    }
    let active = true;
    readDraft(id).then(saved => {
      if (!active) return;
      if (saved) {
        const restored = saved.blocks?.length ? saved.blocks : [newDraftBlock(saved.body)];
        setDraft({ ...saved, body: manuscriptBody(restored), blocks: restored, speakers: saved.speakers ?? [] });
      }
      setStatus(saved ? '초안을 복원했어요' : '이 브라우저에 자동 저장');
    }).catch(() => { if (active) setStatus('초안을 불러오지 못했어요'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [id, editing]);

  function update(next: Draft) {
    setDraft(next);
    if (editing) return;
    const revision = ++latestSave.current;
    setStatus('저장 중…');
    void saveDraft(id, next).then(
      () => {
        if (revision === latestSave.current) setStatus('이 브라우저에 저장됨');
      },
      () => {
        if (revision === latestSave.current) setStatus('초안을 저장하지 못했어요. 다시 시도해 주세요.');
      },
    );
  }

  async function publish() {
    if (publishingNow.current || !ready || !draft.body.trim() || overLimit || (relayRequested && !original)) return;
    const tag = draft.tag;
    if (!tag) {
      setTagError(true);
      tagSelect.current?.focus();
      return;
    }
    publishingNow.current = true;
    setPublishing(true);
    setPublishError('');
    try {
      const content = { body: draft.body, tag, blocks: publicBlocks(blocks, speakers) };
      if (editing) {
        if (await changePublishedPost(editing.id, content)) onPostChanged(postUrl(editing));
        else onLoginRequired();
        return;
      }
      const publicationKey = draft.publicationKey ?? crypto.randomUUID();
      const next = { ...draft, publicationKey };
      setDraft(next);
      const revision = ++latestSave.current;
      await saveDraft(id, next).catch(() => {
        throw new Error('초안을 이 브라우저에 저장하지 못했어요. 다시 시도해 주세요.');
      });
      if (revision === latestSave.current) setStatus('이 브라우저에 저장됨');
      const post = await publishDraft({
        ...content, date: prompt.date, promptId: prompt.id, publicationKey, parentId: original?.id ?? null,
      });
      if (!post) {
        onLoginRequired();
        return;
      }
      await finishDraft(id, next, post).catch(() => {});
      onPublished(post);
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : '글을 게시하지 못했어요. 다시 시도해 주세요.');
    } finally {
      publishingNow.current = false;
      setPublishing(false);
    }
  }

  return <div className="reading">
    <a className="text-link" href={editing ? postUrl(editing) : original ? postUrl(original) : promptUrl(prompt)}>← {editing ? '게시글로' : original ? '원작으로' : '글감으로'}</a>
    <header className="page-title">
      <div className="eyebrow"><span>{editing ? '글 수정' : relayRequested ? '이어서 쓰기' : '비공개 초안'}</span><time dateTime={prompt.date}>{displayDate(prompt.date)}</time></div>
      <h1>{prompt.text}</h1>
      <p>{prompt.question}</p>
      {relayRequested && <p className="relay-context">{original ? `${original.author}의 이야기를 이어 쓰고 있어요.` : '지금은 원작을 이어 쓸 수 없어요. 초안은 계속 편집할 수 있어요.'}</p>}
    </header>
    <div className="editor-bar">
      <span id="draft-body-label">원고</span>
      <span className={overLimit ? 'over-limit' : ''}>{number.format(count)} / 3,000자</span>
    </div>
    {preview ? <div className="preview manuscript" aria-label="원고 미리보기">{draft.body || '아직 작성한 글이 없어요.'}</div> : (
      <BlockEditor blocks={blocks} speakers={speakers} disabled={!ready || publishing}
        onChange={(nextBlocks, nextSpeakers) => update({
          ...draft, body: manuscriptBody(nextBlocks), blocks: nextBlocks, speakers: nextSpeakers,
        })}
        onExit={() => previewButton.current?.focus()} />
    )}
    <div className="draft-status">
      <span id="draft-status" role="status">{status}</span>
      <span id="draft-limit" className={overLimit ? 'over-limit' : ''}>{overLimit ? `${number.format(count - limit)}자 초과` : '공백 포함'}</span>
    </div>
    <div className="editor-footer">
      <label className="draft-tag" htmlFor="draft-tag">글 태그
        <span className="tag-select" data-selected={draft.tag !== null}>
          <select ref={tagSelect} id="draft-tag" value={draft.tag ?? ''} disabled={!ready || publishing} required
            aria-invalid={tagError} aria-describedby={tagError ? 'draft-tag-error' : undefined} onChange={event => {
            const value = event.target.value;
            setTagError(false);
            update({ ...draft, tag: value === 'fiction' || value === 'daily' ? value : null });
          }}>
            <option value="">태그 선택</option>
            {(Object.keys(tags) as Tag[]).map(tag => <option key={tag} value={tag}>{tags[tag]}</option>)}
          </select>
        </span>
      </label>
      <div className="actions editor-actions">
        <button ref={previewButton} className="button" type="button" aria-pressed={preview} onClick={() => setPreview(value => !value)}>{preview ? '계속 쓰기' : '미리보기'}</button>
        <button className="button primary" type="button" aria-describedby="publish-hint"
          disabled={!ready || publishing || !draft.body.trim() || overLimit || (relayRequested && !original)}
          onClick={publish}>{publishing ? '저장 중…' : editing ? '수정 저장' : '저장하기'}</button>
      </div>
    </div>
    <p className="publish-hint" id="publish-hint">{editing ? '수정한 원고와 태그를 게시글에 반영해요.' : '저장하기를 누르면 이 글감의 참여작으로 게시돼요.'}</p>
    {tagError && <p className="over-limit" id="draft-tag-error" role="alert">창작 또는 오늘의 기록 태그를 선택해 주세요.</p>}
    {publishError && <p className="over-limit" role="alert">{publishError}</p>}
  </div>;
}

function Missing() {
  return <div className="page-title"><h1>페이지를 찾을 수 없어요.</h1><a className="text-link" href="/">오늘의 글감으로</a></div>;
}

function canRelay(post: Post) {
  return post.relayEnabled && post.tag === 'fiction' && !post.parentId && !post.originalUnavailable;
}

function Page({ path, library, from, onPublished, ...reactions }: {
  path: string; library: Library; from?: PostSource; onPublished(post: Post): void;
} & Reactions) {
  const [section, key, extra, tail] = path.split('/').slice(1);
  if (!section) {
    const prompt = library.prompts.find(item => item.date === (library.homePromptDate ?? library.today));
    return prompt ? <PromptPage prompt={prompt} today headingDate={library.today} posts={library.posts.filter(post => post.promptId === prompt.id)} />
      : <div className="page-title"><h1>오늘의 글감이 아직 준비되지 않았어요.</h1><a className="text-link" href="/prompts">지난 글감 둘러보기</a></div>;
  }
  const editing = section === 'posts' && extra === 'edit' && !tail;
  if (extra && !editing) return <Missing />;
  if (section === 'popular' && !key) return <Popular {...reactions} />;
  if (section === 'prompts' && !key) return <Archive library={library} />;
  if (section === 'prompts') {
    const prompt = library.prompts.find(item => item.date === key);
    if (prompt) return <PromptPage prompt={prompt} today={prompt.date === library.today} posts={library.posts.filter(post => post.promptId === prompt.id)} />;
  }
  if (section === 'posts' && key) {
    const post = library.posts.find(item => item.id === key);
    const prompt = library.prompts.find(item => item.id === post?.promptId);
    if (editing) return post?.viewerOwns && prompt
      ? <Editor id={post.id} prompt={prompt} editing={post} onPublished={onPublished} {...reactions} />
      : <Missing />;
    if (post && prompt) return <Detail post={post} prompt={prompt} posts={library.posts.filter(item => item.promptId === prompt.id)} from={from} {...reactions} />;
    return <Popular postId={key} source={from === 'liked' ? 'liked' : 'popular'} {...reactions} />;
  }
  if (section === 'write') {
    const draftId = key || library.today;
    const [date, originalId, unexpected] = draftId.split('~');
    const prompt = library.prompts.find(item => item.date === date);
    const original = library.posts.find(item => item.id === originalId && item.promptId === prompt?.id && canRelay(item));
    if (prompt && !unexpected) return <Editor key={draftId} id={draftId} prompt={prompt} original={original}
      relayRequested={Boolean(originalId)} onPublished={onPublished} {...reactions} />;
  }
  return <Missing />;
}

function App() {
  const getLocation = () => window.location.pathname + window.location.search;
  const [locationKey, setLocationKey] = useState(getLocation);
  const [path, search = ''] = locationKey.split('?');
  const [library, setLibrary] = useState<LibraryResponse & { sample?: boolean }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  useEffect(() => {
    const sync = () => setLocationKey(getLocation());
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void loadLibrary(controller.signal).then(data => {
      if (!controller.signal.aborted) setLibrary(data);
    }, () => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  function go(to: string, replace = false) {
    if (to === locationKey) return;
    if (replace) history.replaceState(null, '', to);
    else history.pushState(null, '', to);
    setLocationKey(to);
  }

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element)) return;
    const anchor = event.target.closest<HTMLAnchorElement>('a[href^="/"]');
    if (!anchor || anchor.target || anchor.origin !== window.location.origin) return;
    event.preventDefault();
    go(anchor.pathname + anchor.search);
  }

  const viewer = library?.viewer;
  const datedRoute = /^\/(?:prompts|write)\/(\d{4}-\d{2}-\d{2})(?:~[a-z\d-]+)?$/.exec(path);
  const isProtected = path === '/prompts' || path === '/prompts/' || path === '/mypage'
    || /^\/posts\/[a-z\d-]+\/edit$/.test(path)
    || Boolean(datedRoute && library && datedRoute[1] < library.today && datedRoute[1] !== library.homePromptDate);
  const accountRoute = path === '/login' || path === '/signup';
  const next = nextPage(search);
  const from = new URLSearchParams(search).get('from');

  function refreshLibrary(to: string) {
    setLibrary(undefined);
    setFailed(false);
    setAttempt(value => value + 1);
    go(to, true);
  }

  async function logout() {
    if (logoutPending) return;
    setLogoutPending(true);
    setLogoutError('');
    try {
      await changeSession('logout');
      refreshLibrary('/');
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : '로그아웃하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setLogoutPending(false);
    }
  }

  function showPublished(post: Post) {
    setLibrary(current => current && { ...current, posts: [post, ...current.posts.filter(item => item.id !== post.id)] });
    go(postUrl(post), true);
  }

  function updateLike(id: string, reaction: LikeState) {
    setLibrary(current => current && { ...current, posts: current.posts.map(post => post.id === id ? { ...post, ...reaction } : post) });
  }

  useEffect(() => {
    if (!library) return;
    if (!viewer && isProtected) go(loginLink(path), true);
    if (viewer && accountRoute) go(next, true);
  }, [library, viewer, isProtected, accountRoute, path, next, locationKey]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [locationKey]);

  let screen;
  if (accountRoute && !viewer) {
    screen = <AccountForm key={locationKey} signup={path === '/signup'} next={next} onSuccess={() => refreshLibrary(next)} />;
  } else if (library && (!isProtected || viewer) && !accountRoute) {
    screen = path === '/mypage' && viewer
      ? <MyPage viewer={viewer} logoutPending={logoutPending} onLogout={logout}><MyPosts posts={library.posts} /><LikedPosts /></MyPage>
      : <Page key={locationKey} path={path} library={library} from={from === 'liked' || from === 'popular' || from === 'mine' ? from : undefined}
        onLoginRequired={() => refreshLibrary(loginLink(path))} onLikeChanged={updateLike}
        onPublished={showPublished} onPostChanged={refreshLibrary} />;
  } else if (failed) {
    screen = <div className="page-title"><h1>글감을 불러오지 못했어요.</h1><button type="button" className="button" onClick={() => { setFailed(false); setAttempt(count => count + 1); }}>다시 시도</button></div>;
  } else {
    screen = <p role="status">화면을 불러오는 중이에요.</p>;
  }

  return <div className="app" onClick={navigate}>
    <a className="skip-link" href="#main-content">본문으로 건너뛰기</a>
    <header className="site-header">
      <div className="shell header-inner">
        <a href="/" className="brand">WebSso<span aria-hidden="true">.</span></a>
        <nav aria-label="주 메뉴">
          <a href="/" aria-current={path === '/' ? 'page' : undefined}>오늘의 글감</a>
          <a href="/prompts" aria-current={path.startsWith('/prompts') ? 'page' : undefined}>글감 보관함</a>
          <a href="/popular" aria-current={path === '/popular' ? 'page' : undefined}>인기 웹쏘</a>
          {viewer
            ? <><a href="/mypage" aria-current={path === '/mypage' ? 'page' : undefined}>마이페이지</a>
              <button className="nav-logout" type="button" disabled={logoutPending} onClick={logout}>
                {logoutPending ? '로그아웃 중…' : '로그아웃'}
              </button></>
            : <><a href="/login" aria-current={path === '/login' ? 'page' : undefined}>로그인</a><a href="/signup" aria-current={path === '/signup' ? 'page' : undefined}>회원가입</a></>}
        </nav>
      </div>
    </header>
    {logoutError && <p className="shell logout-error" role="alert">{logoutError}</p>}
    <main id="main-content" className={path === '/' ? 'shell home-page' : 'shell'} tabIndex={-1}>
      {screen}
    </main>
    <footer className="site-footer"><div className="shell"><strong>WebSso</strong><span>같은 글감, 다른 이야기</span>{library?.sample && <span className="demo-label">샘플 콘텐츠</span>}</div></footer>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
