import React, { useMemo, useState } from 'react';
import { Clock, Headphones, Play, Search, SlidersHorizontal, Tag, User, X } from 'lucide-react';
import { AudioTrackItem, useMediaPlayer } from '../context/MediaPlayerContext';
import { useSite } from '../context/SiteContext';
import { getEmbedUrl, sanitizeExternalUrl, toDate } from '../lib/utils';
import { Post, PostType } from '../types/editorial';
import { ArticleCard } from './ArticleCard';
import { AnimatePresence, motion } from 'motion/react';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EmptyState,
  FilterChip,
  SectionHeader,
} from './ui/EditorialPrimitives';
import {
  EDITORIAL_EASE,
  EditorialEditionReveal,
  EditorialStaggerGroup,
  EditorialStaggerItem,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';

interface SearchPageProps {
  initialCategorySlug?: string;
  initialTag?: string;
  initialSeriesSlug?: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 3) return Math.abs(m - n);
  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function highlightMatchReact(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return text;
  const normText = normalizeText(text);
  const normQuery = normalizeText(trimmed);
  const idx = normText.indexOf(normQuery);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + trimmed.length);
  const after = text.slice(idx + trimmed.length);
  return (
    <>
      {before}
      <mark className="bg-[var(--editorial-primary)]/18 text-[var(--editorial-primary)] px-0.5 rounded-xs font-bold">
        {match}
      </mark>
      {after}
    </>
  );
}

export const SearchPage: React.FC<SearchPageProps> = ({
  initialCategorySlug,
  initialTag,
  initialSeriesSlug,
}) => {
  const {
    publishedPosts,
    hasMorePublishedPosts,
    loadMorePublishedPosts,
    categories,
    collaborators,
    adminIdentities,
    seriesList,
    currentPath,
    navigate,
  } = useSite();
  const { playTrack } = useMediaPlayer();
  const motionDisabled = useEditorialMotionDisabled();

  const initialQueryFromUrl = useMemo(() => {
    const queryIdx = currentPath.indexOf('?');
    if (queryIdx !== -1) {
      return new URLSearchParams(currentPath.slice(queryIdx + 1)).get('q') || '';
    }
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('q') || '';
    }
    return '';
  }, [currentPath]);

  const [queryText, setQueryText] = useState(initialQueryFromUrl);
  const [typeFilter, setTypeFilter] = useState<'all' | PostType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategorySlug || 'all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d' | '365d'>('all');
  const [archiveMonth, setArchiveMonth] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'date' | 'views'>('relevance');
  const [activeTag, setActiveTag] = useState<string>(initialTag || '');

  React.useEffect(() => {
    setQueryText(initialQueryFromUrl);
  }, [initialQueryFromUrl]);

  React.useEffect(() => {
    setCategoryFilter(initialCategorySlug || 'all');
  }, [initialCategorySlug]);

  React.useEffect(() => {
    setActiveTag(initialTag || '');
  }, [initialTag]);

  const activeCategory = categories.find((c) => c.slug === categoryFilter);
  const activeSeries = seriesList.find((s) => s.slug === initialSeriesSlug);

  const archiveMonths = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of publishedPosts) {
      const d = toDate(p.publishedAt || p.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map.has(ym)) {
        const label = d.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
        map.set(ym, label.charAt(0).toUpperCase() + label.slice(1));
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [publishedPosts]);

  const tagCloud = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of publishedPosts) {
      for (const t of p.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [publishedPosts]);

  const suggestions = useMemo(() => {
    const q = normalizeText(queryText.trim());
    if (q.length < 2) return { posts: [] as Post[], tags: [] as string[], authors: [] as { id: string; name: string }[] };

    const posts = publishedPosts
      .filter(
        (p) =>
          normalizeText(p.title).includes(q) ||
          normalizeText(p.authorName).includes(q) ||
          (p.tags || []).some((t) => normalizeText(t).includes(q))
      )
      .slice(0, 4);

    const tags = tagCloud
      .map(([tag]) => tag)
      .filter((t) => normalizeText(t).includes(q))
      .slice(0, 3);

    const seenAuthors = new Map<string, string>();
    seenAuthors.set('owner', adminIdentities.owner.name);
    seenAuthors.set('magazine', adminIdentities.magazine.name);
    for (const col of collaborators) {
      if (col.status === 'active') seenAuthors.set(col.uid, col.name);
    }
    const authors = Array.from(seenAuthors.entries())
      .map(([id, name]) => ({ id, name }))
      .filter((a) => normalizeText(a.name).includes(q))
      .slice(0, 3);

    return { posts, tags, authors };
  }, [queryText, publishedPosts, tagCloud, collaborators, adminIdentities]);

  const { results, usedFuzzy } = useMemo(() => {
    const rawQ = queryText.trim();
    const q = normalizeText(rawQ);
    const now = Date.now();
    const dayMs = 86400000;

    const passesFacets = (p: Post) => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && p.categorySlug !== categoryFilter) return false;
      if (activeSeries && p.seriesId !== activeSeries.id) return false;
      if (authorFilter !== 'all' && p.authorId !== authorFilter && p.authorProfileId !== authorFilter) return false;
      if (activeTag && !(p.tags || []).includes(activeTag)) return false;

      const d = toDate(p.publishedAt || p.createdAt);
      const pubTime = d.getTime();
      if (dateFilter === 'today' && now - pubTime > dayMs) return false;
      if (dateFilter === '7d' && now - pubTime > 7 * dayMs) return false;
      if (dateFilter === '30d' && now - pubTime > 30 * dayMs) return false;
      if (dateFilter === '365d' && now - pubTime > 365 * dayMs) return false;

      if (archiveMonth !== 'all') {
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (ym !== archiveMonth) return false;
      }
      return true;
    };

    const scored: Array<{ post: Post; score: number }> = [];

    for (const p of publishedPosts) {
      if (!passesFacets(p)) continue;

      if (!q) {
        scored.push({ post: p, score: 1 });
        continue;
      }

      let score = 0;
      if (normalizeText(p.title).includes(q)) score += 10;
      if (normalizeText(p.subtitle || '').includes(q)) score += 5;
      if (normalizeText(p.authorName).includes(q)) score += 6;
      if (normalizeText(p.summary30s || '').includes(q)) score += 4;
      if (normalizeText(p.regionTag || '').includes(q)) score += 4;
      if ((p.tags || []).some((t) => normalizeText(t).includes(q))) score += 4;
      const bodyText = normalizeText((p.blocks || []).map((b) => b.text || '').join(' '));
      if (bodyText.includes(q)) score += 2;

      if (score > 0) scored.push({ post: p, score });
    }

    let fuzzy = false;
    if (scored.length === 0 && q.length >= 4) {
      const tokens = q.split(/\s+/).filter((t) => t.length >= 4);
      for (const p of publishedPosts) {
        if (!passesFacets(p)) continue;
        const words = normalizeText(
          `${p.title} ${p.authorName} ${(p.tags || []).join(' ')} ${p.regionTag || ''}`
        )
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 4);

        let fuzzyHits = 0;
        for (const tok of tokens) {
          if (words.some((w) => levenshtein(tok, w) <= 2)) {
            fuzzyHits += 1;
          }
        }
        if (fuzzyHits > 0) {
          fuzzy = true;
          scored.push({ post: p, score: fuzzyHits });
        }
      }
    }

    scored.sort((a, b) => {
      if (sortBy === 'views') {
        return (b.post.viewCount || 0) - (a.post.viewCount || 0);
      }
      if (!q && Boolean(a.post.pinnedInFeed) !== Boolean(b.post.pinnedInFeed)) {
        return a.post.pinnedInFeed ? -1 : 1;
      }
      if (sortBy === 'relevance' && q) {
        if (b.score !== a.score) return b.score - a.score;
      }
      return (
        toDate(b.post.publishedAt || b.post.createdAt).getTime() -
        toDate(a.post.publishedAt || a.post.createdAt).getTime()
      );
    });

    return { results: scored.map((s) => s.post), usedFuzzy: fuzzy };
  }, [
    publishedPosts,
    queryText,
    typeFilter,
    categoryFilter,
    activeSeries,
    authorFilter,
    activeTag,
    dateFilter,
    archiveMonth,
    sortBy,
  ]);

  const pageTitle = activeSeries
    ? activeSeries.title
    : activeTag
    ? `Etiqueta: #${activeTag}`
    : activeCategory
    ? activeCategory.name
    : 'Buscador y archivo editorial';

  const clearFilters = () => {
    setQueryText('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setAuthorFilter('all');
    setDateFilter('all');
    setArchiveMonth('all');
    setActiveTag('');
    setSortBy('relevance');
  };

  const hasSuggestions =
    suggestions.posts.length > 0 || suggestions.tags.length > 0 || suggestions.authors.length > 0;

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (authorFilter !== 'all' ? 1 : 0) +
    (dateFilter !== 'all' ? 1 : 0) +
    (archiveMonth !== 'all' ? 1 : 0) +
    (activeTag ? 1 : 0);

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-12 space-y-8 animate-fade-up`}>
      <SectionHeader
        kicker={
          activeSeries
            ? 'Expediente y dossier especial'
            : activeTag
            ? 'Archivo temático'
            : activeCategory
            ? 'Sección editorial'
            : 'Explorador de contenidos'
        }
        title={pageTitle}
        subtitle={activeSeries?.description || activeCategory?.description}
        action={
          activeSeries ? (
            <EditorialButton
              variant="primary"
              size="sm"
              onClick={() => navigate(`/expediente/${activeSeries.slug}`)}
            >
              <span>Ver expediente completo</span>
            </EditorialButton>
          ) : undefined
        }
      />

      {activeSeries &&
        results.length > 0 &&
        (() => {
          const orderedSeriesPosts = [...results].sort((a, b) => {
            const epA = (a.seasonNumber || 1) * 10000 + (a.episodeNumber || 999);
            const epB = (b.seasonNumber || 1) * 10000 + (b.episodeNumber || 999);
            if (epA !== epB) return epA - epB;
            return (
              toDate(a.publishedAt || a.createdAt).getTime() -
              toDate(b.publishedAt || b.createdAt).getTime()
            );
          });
          const playableAudioQueue: AudioTrackItem[] = orderedSeriesPosts
            .filter((p) => {
              if (p.type !== 'audio' || !p.mediaUrl) return false;
              const info = getEmbedUrl(p.mediaUrl);
              return info.kind === 'audio' || info.kind === 'link';
            })
            .map((p) => ({
              postId: p.id,
              title: p.title,
              slug: p.slug,
              authorName: p.authorName,
              mediaUrl: sanitizeExternalUrl(p.mediaUrl || ''),
              coverImage: p.coverImage,
              seasonNumber: p.seasonNumber,
              episodeNumber: p.episodeNumber,
            }))
            .filter((t) => Boolean(t.mediaUrl));

          return (
            <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                    Índice cronológico de la serie ({orderedSeriesPosts.length} entregas)
                  </p>
                  <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                    Lista de episodios y entregas
                  </h2>
                </div>
                {playableAudioQueue.length > 0 && (
                  <EditorialButton onClick={() => playTrack(playableAudioQueue[0], playableAudioQueue)}>
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                    <span>Reproducir serie en audio ({playableAudioQueue.length})</span>
                  </EditorialButton>
                )}
              </div>
              <ol className="divide-y divide-[var(--editorial-border)]">
                {orderedSeriesPosts.map((ep, idx) => {
                  const epAudio = playableAudioQueue.find((t) => t.postId === ep.id);
                  return (
                    <li key={ep.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="font-tabular text-xs font-bold text-[var(--editorial-primary)] w-8 shrink-0">
                          {ep.episodeNumber ? `Ep.${ep.episodeNumber}` : `0${idx + 1}`}
                        </span>
                        <a
                          href={`/articulo/${ep.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/articulo/${ep.slug}`);
                          }}
                          className="font-display font-bold hover:text-[var(--editorial-primary)] truncate text-[var(--editorial-ink)]"
                        >
                          {ep.title}
                        </a>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-xs text-[var(--editorial-muted)]">
                        <span className="inline-flex items-center gap-1 font-tabular">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {ep.mediaDurationLabel || `${ep.readTimeMinutes} min`}
                        </span>
                        {epAudio && (
                          <button
                            type="button"
                            onClick={() => playTrack(epAudio, playableAudioQueue)}
                            aria-label={`Reproducir ${ep.title}`}
                            className="p-1.5 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] hover:bg-[var(--editorial-primary)] hover:text-white cursor-pointer transition-colors"
                          >
                            <Play className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })()}

      {/* Search Bar & Filters */}
      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-4 shadow-xs">
        <div className="relative">
          <div className="flex items-center min-h-[48px] rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] focus-within:border-[var(--editorial-primary)] focus-within:ring-2 focus-within:ring-[var(--editorial-primary)]/15 transition-colors">
            <Search className="w-5 h-5 text-[var(--editorial-muted)] ml-3.5 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Buscar por titular, texto, región, etiqueta, periodista o medio..."
              aria-label="Buscar publicaciones"
              className="w-full px-3 py-3 bg-transparent text-sm sm:text-base text-[var(--editorial-ink)] placeholder:text-[var(--editorial-muted)]/70 focus:outline-none"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                aria-label="Borrar búsqueda"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center mr-1 rounded-full text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {hasSuggestions && (
              <motion.div
                initial={motionDisabled ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={motionDisabled ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                className="mt-1.5 rounded-xl overflow-hidden border border-[var(--editorial-border)] bg-[var(--editorial-surface)] divide-y divide-[var(--editorial-border)] shadow-lg"
              >
                {suggestions.posts.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(`/articulo/${s.slug}`)}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-[var(--editorial-surface-subtle)] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="font-display font-bold text-[var(--editorial-ink)]">
                      {highlightMatchReact(s.title, queryText)}
                    </span>
                    <span className="text-xs text-[var(--editorial-muted)] shrink-0">
                      {highlightMatchReact(s.authorName, queryText)}
                    </span>
                  </button>
                ))}
                {suggestions.tags.map((tag) => (
                  <button
                    key={`tag_${tag}`}
                    type="button"
                    onClick={() => setActiveTag(tag)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[var(--editorial-surface-subtle)] flex items-center gap-2 cursor-pointer text-[var(--editorial-primary)] font-display font-bold uppercase"
                  >
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Etiqueta #{highlightMatchReact(tag, queryText)}</span>
                  </button>
                ))}
                {suggestions.authors.map((a) => (
                  <button
                    key={`auth_${a.id}`}
                    type="button"
                    onClick={() => setAuthorFilter(a.id)}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[var(--editorial-surface-subtle)] flex items-center gap-2 cursor-pointer text-[var(--editorial-ink)] font-display font-bold uppercase"
                  >
                    <User className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                    <span>Filtrar por autor/a: {highlightMatchReact(a.name, queryText)}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['all', 'Todo'],
              ['article', 'Artículos'],
              ['gallery', 'Galerías'],
              ['video', 'Videos'],
              ['audio', 'Audio / Pódcast'],
              ['infographic', 'Infografías'],
              ['document', 'Documentos'],
            ] as const
          ).map(([val, label]) => (
            <FilterChip key={val} active={typeFilter === val} onClick={() => setTypeFilter(val)}>
              {label}
            </FilterChip>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--editorial-border)]">
          <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Refinar:
          </span>

          <select
            aria-label="Categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 min-h-[40px] rounded-full bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15"
          >
            <option value="all">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Colaborador o medio"
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            className="px-3.5 py-2 min-h-[40px] rounded-full bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15"
          >
            <option value="all">Todos los autores y medios</option>
            <option value="owner">{adminIdentities.owner.name}</option>
            <option value="magazine">{adminIdentities.magazine.name}</option>
            {collaborators
              .filter((col) => col.status === 'active')
              .map((col) => (
                <option key={col.uid} value={col.uid}>
                  {col.name}
                </option>
              ))}
          </select>

          <select
            aria-label="Fecha"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | '7d' | '30d' | '365d')}
            className="px-3.5 py-2 min-h-[40px] rounded-full bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15"
          >
            <option value="all">Cualquier fecha</option>
            <option value="today">Hoy</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="365d">Último año</option>
          </select>

          <select
            aria-label="Archivo por mes y año"
            value={archiveMonth}
            onChange={(e) => setArchiveMonth(e.target.value)}
            className="px-3.5 py-2 min-h-[40px] rounded-full bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15"
          >
            <option value="all">Archivo (todos los meses)</option>
            {archiveMonths.map(([ym, label]) => (
              <option key={ym} value={ym}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Ordenar resultados"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'relevance' | 'date' | 'views')}
            className="px-3.5 py-2 min-h-[40px] rounded-full bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15"
          >
            <option value="relevance">Por relevancia</option>
            <option value="date">Más recientes</option>
            <option value="views">Más leídas</option>
          </select>

          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag('')}
              className="px-3.5 py-2 min-h-[40px] rounded-full border border-[var(--editorial-primary)] text-[var(--editorial-primary)] text-xs font-display font-bold uppercase cursor-pointer transition-colors"
            >
              Quitar #{activeTag} ×
            </button>
          )}
          {(activeFilterCount > 0 || queryText.trim()) && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto px-3.5 py-2 min-h-[40px] rounded-full text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
            >
              Reiniciar filtros ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-display font-bold uppercase tracking-widest text-[var(--editorial-muted)] font-tabular">
          {results.length} {results.length === 1 ? 'publicación encontrada' : 'publicaciones encontradas'}
        </p>
        {usedFuzzy && (
          <p className="text-xs text-[var(--editorial-muted)]">
            Mostrando coincidencias aproximadas para <strong>«{queryText.trim()}»</strong>.
          </p>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          kicker="Archivo editorial"
          title="Sin coincidencias"
          description="No se encontraron publicaciones con los criterios seleccionados."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <EditorialButton variant="secondary" onClick={clearFilters}>
                Limpiar filtros
              </EditorialButton>
              {hasMorePublishedPosts && (
                <EditorialButton variant="primary" onClick={loadMorePublishedPosts}>
                  Cargar más del archivo
                </EditorialButton>
              )}
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {results.map((p) => (
              <EditorialStaggerItem key={p.id}>
                <ArticleCard post={p} />
              </EditorialStaggerItem>
            ))}
          </EditorialStaggerGroup>
          {hasMorePublishedPosts && (
            <div className="text-center">
              <EditorialButton variant="secondary" size="lg" onClick={loadMorePublishedPosts}>
                Cargar más del archivo
              </EditorialButton>
            </div>
          )}
        </div>
      )}

      {tagCloud.length > 0 && (
        <EditorialEditionReveal className="pt-8 border-t border-[var(--editorial-border)] space-y-3">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wider flex items-center gap-2 text-[var(--editorial-ink)]">
            <Tag className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Nube de etiquetas</span>
          </h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {tagCloud.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`font-display uppercase tracking-wide cursor-pointer hover:text-[var(--editorial-primary)] transition-colors ${
                  activeTag === tag
                    ? 'text-[var(--editorial-primary)] font-extrabold underline'
                    : 'text-[var(--editorial-ink)]/85'
                }`}
                style={{ fontSize: `${Math.min(20, 12 + count * 2)}px` }}
              >
                #{tag}{' '}
                <span className="text-[11px] font-tabular text-[var(--editorial-muted)]">({count})</span>
              </button>
            ))}
          </div>
        </EditorialEditionReveal>
      )}
    </main>
  );
};
