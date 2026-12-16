import { Post } from '../types/editorial';

export interface ReadingHistoryEntry {
  postId: string;
  slug: string;
  title: string;
  categoryName: string;
  authorName: string;
  readTimeMinutes: number;
  coverImage?: string;
  progress: number;
  updatedAt: number;
}

export type ReadingHistoryItem = ReadingHistoryEntry;

const STORAGE_KEY = 'revista_reading_history_v1';
const UPDATE_EVENT = 'revista-reading-history-updated';
const MAX_ITEMS = 20;

export function getReadingHistory(): ReadingHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ReadingHistoryEntry =>
          Boolean(item) &&
          typeof item.postId === 'string' &&
          typeof item.slug === 'string' &&
          typeof item.title === 'string'
      )
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function saveReadingHistory(entries: ReadingHistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ITEMS)));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // Ignorar límites de almacenamiento en navegación privada
  }
}

export function recordReadingProgress(post: Post, progressPercent: number): void {
  if (typeof window === 'undefined' || !post?.id || post.status !== 'published') return;
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const existing = getReadingHistory();
  const prev = existing.find((item) => item.postId === post.id);
  const nextProgress = prev ? Math.max(prev.progress, clamped) : clamped;

  const entry: ReadingHistoryEntry = {
    postId: post.id,
    slug: post.slug,
    title: post.title,
    categoryName: post.categoryName || 'Actualidad',
    authorName: post.authorName || 'Redacción',
    readTimeMinutes: post.readTimeMinutes || 4,
    coverImage: post.coverImage,
    progress: nextProgress,
    updatedAt: Date.now(),
  };

  const filtered = existing.filter((item) => item.postId !== post.id);
  saveReadingHistory([entry, ...filtered]);
}

export function removeReadingHistoryItem(postId: string): void {
  const filtered = getReadingHistory().filter((item) => item.postId !== postId);
  saveReadingHistory(filtered);
}

export function clearReadingHistory(): void {
  saveReadingHistory([]);
}

export function subscribeReadingHistory(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onUpdate = () => listener();
  window.addEventListener(UPDATE_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(UPDATE_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}
