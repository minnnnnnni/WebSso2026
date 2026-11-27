import type { Post, Tag } from './content';

export interface DraftBlock {
  id: string;
  text: string;
  speakerId: string | null;
}

export interface DraftSpeaker {
  id: string;
  name: string;
  pinned: boolean;
  lastUsed: number;
}

export interface Draft {
  body: string;
  tag: Tag | null;
  publicationKey?: string;
  blocks?: DraftBlock[];
  speakers?: DraftSpeaker[];
}

const database = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('websso', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('drafts');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error('다른 탭에서 저장소를 사용 중이에요.'));
});
void database.catch(() => {});

export async function readDraft(id: string): Promise<Draft | undefined> {
  const db = await database;
  return new Promise((resolve, reject) => {
    const request = db.transaction('drafts').objectStore('drafts').get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveDraft(id: string, draft: Draft) {
  const db = await database;
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('drafts', 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore('drafts').put(draft, id);
  });
}

export async function finishDraft(id: string, submitted: Draft, post: Post) {
  const db = await database;
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('drafts', 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    const store = transaction.objectStore('drafts');
    const request = store.get(id);
    request.onsuccess = () => {
      const current: Draft | undefined = request.result;
      if (!current || current.publicationKey !== submitted.publicationKey) return;
      if (current.body === post.body && current.tag === post.tag
        && JSON.stringify(current.blocks) === JSON.stringify(submitted.blocks)
        && JSON.stringify(current.speakers) === JSON.stringify(submitted.speakers)) {
        store.delete(id);
      } else {
        const { publicationKey, ...draft } = current;
        store.put(draft, id);
      }
    };
  });
}
