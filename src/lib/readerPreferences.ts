const TOPICS_KEY = 'revista_reader_topics_v1';
const UPDATE_EVENT = 'revista-reader-topics-updated';

export function getFollowedCategorySlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TOPICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 12);
  } catch {
    return [];
  }
}

export function setFollowedCategorySlugs(slugs: string[]): void {
  if (typeof window === 'undefined') return;
  const unique = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean))).slice(0, 12);
  try {
    localStorage.setItem(TOPICS_KEY, JSON.stringify(unique));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {
    // Ignorar restricciones de almacenamiento
  }
}

export function toggleFollowedCategorySlug(slug: string): string[] {
  const current = getFollowedCategorySlugs();
  const next = current.includes(slug)
    ? current.filter((item) => item !== slug)
    : [...current, slug];
  setFollowedCategorySlugs(next);
  return next;
}

export function subscribeFollowedCategories(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onUpdate = () => listener();
  window.addEventListener(UPDATE_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(UPDATE_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}
