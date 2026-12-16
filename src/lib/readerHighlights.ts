export interface ReaderHighlight {
  id: string;
  postId: string;
  slug: string;
  postTitle: string;
  authorName: string;
  categoryName?: string;
  quote: string;
  note?: string;
  createdAt: number;
}

const STORAGE_KEY = 'revista_reader_highlights_v1';
const UPDATE_EVENT = 'revista-reader-highlights-updated';
const MAX_HIGHLIGHTS = 80;

export function getReaderHighlights(): ReaderHighlight[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ReaderHighlight =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.postId === 'string' &&
          typeof item.quote === 'string'
      )
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, MAX_HIGHLIGHTS);
  } catch {
    return [];
  }
}

function saveHighlights(items: ReaderHighlight[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HIGHLIGHTS)));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // Ignorar límites de almacenamiento privado
  }
}

export function addReaderHighlight(payload: {
  postId: string;
  slug: string;
  postTitle: string;
  authorName: string;
  categoryName?: string;
  quote: string;
  note?: string;
}): ReaderHighlight {
  const cleanQuote = payload.quote.trim().replace(/\s+/g, ' ').slice(0, 600);
  const cleanNote = payload.note?.trim().slice(0, 400);
  const existing = getReaderHighlights();
  const duplicate = existing.find(
    (h) => h.postId === payload.postId && h.quote.toLowerCase() === cleanQuote.toLowerCase()
  );
  if (duplicate) {
    if (cleanNote && cleanNote !== duplicate.note) {
      const updated = existing.map((h) =>
        h.id === duplicate.id ? { ...h, note: cleanNote, createdAt: Date.now() } : h
      );
      saveHighlights(updated);
      return { ...duplicate, note: cleanNote };
    }
    return duplicate;
  }

  const item: ReaderHighlight = {
    id: `hl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    postId: payload.postId,
    slug: payload.slug,
    postTitle: payload.postTitle,
    authorName: payload.authorName,
    ...(payload.categoryName ? { categoryName: payload.categoryName } : {}),
    quote: cleanQuote,
    ...(cleanNote ? { note: cleanNote } : {}),
    createdAt: Date.now(),
  };

  saveHighlights([item, ...existing]);
  return item;
}

export function removeReaderHighlight(id: string): void {
  saveHighlights(getReaderHighlights().filter((h) => h.id !== id));
}

export function clearReaderHighlights(): void {
  saveHighlights([]);
}

export function subscribeReaderHighlights(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onUpdate = () => listener();
  window.addEventListener(UPDATE_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(UPDATE_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}
