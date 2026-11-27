/// <reference types="vite/client" />

import type { ManuscriptBlock } from './manuscript';

export type Tag = 'fiction' | 'daily';

export interface Prompt {
  id: string;
  date: string;
  kind: string;
  text: string;
  question: string;
}

export interface Post {
  id: string;
  promptId: string;
  date: string;
  author: string;
  tag: Tag | null;
  publishedAt: string;
  body: string;
  likes: number;
  relayEnabled: boolean;
  parentId: string | null;
  originalUnavailable?: boolean;
  viewerLiked?: boolean;
  viewerOwns?: boolean;
}

export interface RankedPost {
  post: Post;
  prompt: Prompt;
  weeklyLikes: number;
  demoOnly: boolean;
}

export interface Ranking {
  entries: RankedPost[];
  demo: boolean;
}

export interface Library {
  today: string;
  homePromptDate?: string;
  prompts: Prompt[];
  posts: Post[];
}

export interface Viewer {
  id: string;
  username: string;
  displayName: string;
}

export interface LibraryResponse extends Library {
  viewer: Viewer | null;
}

export const tags: Record<Tag, string> = { fiction: '창작', daily: '오늘의 기록' };

const koreanDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const dateFor = (daysAgo: number) => koreanDay.format(Date.now() - daysAgo * 86_400_000);
const today = dateFor(0);

export const demo: Library = {
  today,
  prompts: [
    { id: 'demo-sunset', date: today, kind: '첫 문장', text: '그날 노을빛은 유달리 번쩍였다.', question: '어떤 풍경을 볼 때 문득 떠오르는 사람이 있나요?' },
  ],
  posts: ([
    { id: 'the-last-train', date: today, author: '모연', tag: 'fiction', publishedAt: `${today}T00:10:00Z`, body: '그날 노을빛은 유달리 번쩍였다. 지하철 창에 걸린 주황색이 휙 지나가자, 맞은편에 앉은 아이가 유리창을 두드렸다.\n\n“저기요. 아까 지나간 역, 이름이 뭐였어요?”\n\n나는 대답하려다 멈췄다. 창밖으로 같은 역이 한 번 더 나타났다.', likes: 18, relayEnabled: true, parentId: null },
    { id: 'way-home', date: today, author: '해온', tag: 'daily', publishedAt: `${today}T00:20:00Z`, body: '퇴근길에 신호등이 오래 빨간색이었다. 휴대폰을 보려다가 건물 사이로 들어오는 빛을 한참 봤다.\n\n어릴 때는 그런 빛이 들면 밥 먹으라는 소리가 뒤따랐다. 집에 거의 도착했을 때 오랜만에 엄마한테 전화를 걸었다.', likes: 12, relayEnabled: false, parentId: null },
    { id: 'the-postcard', date: today, author: '소금', tag: 'daily', publishedAt: `${today}T00:30:00Z`, body: '하루 동안 딱 하나만 남길 수 있는 카메라가 있다면, 오늘은 노을 대신 그 아래에서 잠들어 있던 고양이를 찍었을 것이다.', likes: 12, relayEnabled: false, parentId: null },
    { id: 'same-station', date: today, author: '은재', tag: 'fiction', publishedAt: `${today}T00:40:00Z`, body: '아이의 물음에 대답한 것은 내가 아니었다. 아무도 켜지 않은 안내 방송에서 우리 동네의 옛 이름이 흘러나왔다.', likes: 7, relayEnabled: false, parentId: 'the-last-train' },
  ] satisfies Omit<Post, 'promptId'>[]).map(post => ({ ...post, promptId: 'demo-sunset' })),
};

export async function loadLibrary(signal: AbortSignal): Promise<LibraryResponse & { sample?: boolean }> {
  const response = await fetch('/api/v1/library', { signal });
  if (import.meta.env.DEV && response.headers.get('content-type')?.includes('text/html')) {
    return { ...demo, viewer: null, sample: true };
  }
  if (!response.ok) throw new Error('글을 불러오지 못했어요.');
  return response.json();
}

export async function loadRanking(signal: AbortSignal, source: 'popular' | 'liked' = 'popular'): Promise<Ranking> {
  const response = await fetch(`/api/v1/${source}`, { signal });
  if (source === 'popular' && import.meta.env.DEV && response.headers.get('content-type')?.includes('text/html')) {
    return {
      demo: true,
      entries: [...demo.posts]
        .sort((a, b) => b.likes - a.likes || a.publishedAt.localeCompare(b.publishedAt))
        .map(post => ({ post, prompt: demo.prompts[0], weeklyLikes: post.likes, demoOnly: true })),
    };
  }
  if (!response.ok) throw new Error('인기 글을 불러오지 못했어요.');
  return response.json();
}

export interface LikeState {
  likes: number;
  viewerLiked: boolean;
}

export async function savePostLike(postId: string, liked: boolean): Promise<LikeState | null> {
  const response = await fetch('/api/v1/likes', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-websso-request': '1' },
    body: JSON.stringify({ postId, liked }),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('좋아요를 저장하지 못했어요. 다시 시도해 주세요.');
  return response.json();
}

const authErrors: Record<string, string> = {
  INVALID_INPUT: '아이디, 비밀번호, 닉네임 형식을 확인해 주세요.',
  INVALID_CREDENTIALS: '아이디 또는 비밀번호가 올바르지 않아요.',
  USERNAME_TAKEN: '이미 사용 중인 아이디예요.',
  TOO_MANY_ATTEMPTS: '시도가 너무 많아요. 15분 뒤에 다시 시도해 주세요.',
  DEMO_UNAVAILABLE: '지금은 데모 계정에 접속할 수 없어요. 잠시 뒤 다시 시도해 주세요.',
};

export async function changeSession(action: 'login' | 'signup' | 'logout', values?: Record<string, string | boolean>) {
  const response = await fetch(`/api/v1/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-websso-request': '1' },
    body: JSON.stringify(values ?? {}),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    if (import.meta.env.DEV) throw new Error('이 미리보기 주소에 로컬 회원 API가 연결되어 있지 않아요.');
    throw new Error('회원 기능에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.');
  }
  const data: { viewer: Viewer | null; error?: string } = await response.json();
  if (!response.ok) throw new Error(authErrors[data.error ?? ''] ?? '회원 기능에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.');
  return data.viewer;
}

const publishErrors: Record<string, string> = {
  TAG_REQUIRED: '창작 또는 오늘의 기록 태그를 선택해 주세요.',
  EMPTY_POST: '본문을 입력해 주세요.',
  POST_TOO_LONG: '3,000자 이하의 글을 게시할 수 있어요.',
  RELAY_UNAVAILABLE: '지금은 원작을 이어 쓸 수 없어요. 초안은 이 브라우저에 남아 있어요.',
  PROMPT_UNAVAILABLE: '지금은 이 글감에 게시할 수 없어요.',
  POST_UNAVAILABLE: '이미 게시한 글을 지금은 볼 수 없어요.',
};

interface PostContent {
  body: string;
  blocks: ManuscriptBlock[];
  tag: Tag;
}

export interface EditablePost {
  body: string;
  blocks: ManuscriptBlock[] | null;
  tag: Tag | null;
}

export async function publishDraft(values: PostContent & {
  date: string; promptId: string; parentId: string | null; publicationKey: string;
}): Promise<Post | null> {
  const response = await fetch('/api/v1/posts', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-websso-request': '1' },
    body: JSON.stringify(values),
  });
  if (response.status === 401) return null;
  const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
  if (!response.ok || !data?.post) {
    throw new Error(publishErrors[data?.error] ?? '글을 게시하지 못했어요. 다시 시도해 주세요.');
  }
  return data.post;
}

export async function readPublishedPost(id: string, signal: AbortSignal): Promise<EditablePost> {
  const response = await fetch(`/api/v1/posts/${id}`, { signal });
  if (!response.ok) throw new Error('수정할 글을 불러오지 못했어요.');
  return response.json();
}

export async function changePublishedPost(id: string, values?: PostContent) {
  const response = await fetch(`/api/v1/posts/${id}`, {
    method: values ? 'PATCH' : 'DELETE',
    headers: { 'content-type': 'application/json', 'x-websso-request': '1' },
    body: values ? JSON.stringify(values) : undefined,
  });
  if (response.status === 401) return false;
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(publishErrors[data?.error] ?? (values ? '글을 수정하지 못했어요.' : '글을 삭제하지 못했어요.'));
  }
  return true;
}

export function displayDate(value: string) {
  return value.replaceAll('-', '.');
}
