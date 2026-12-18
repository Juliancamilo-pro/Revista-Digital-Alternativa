import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCheck,
  Clock,
  FolderOpen,
  Headphones,
  Lock,
  MapPin,
  Mic,
  Newspaper,
  Pause,
  Play,
  Search,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useDataSaver } from '../context/DataSaverContext';
import { useMediaPlayer } from '../context/MediaPlayerContext';
import { useSite } from '../context/SiteContext';
import { useTheme } from '../context/ThemeContext';
import {
  ReadingHistoryItem,
  getReadingHistory,
  subscribeReadingHistory,
} from '../lib/readingHistory';
import {
  areEditorialLabelsEqual,
  formatDateEs,
  getEditorialKindLabel,
  sanitizeExternalUrl,
} from '../lib/utils';
import { HomepageSectionConfig, Post, PostType } from '../types/editorial';
import { computeDaysWithoutResponse, formatIsoDateEs } from '../lib/tolimaData';
import { ArticleCard } from './ArticleCard';
import { EditorialImage } from './EditorialImage';
import { EditorialHomeSkeleton } from './EditorialSkeletons';
import { PersonalFeedSection } from './PersonalFeedSection';
import { TolimaColombiaMap, matchesPostRegion } from './TolimaColombiaMap';
import { TricolorHairline } from './TolimaAccents';
import { TypographicCover } from './editorial/TypographicCover';
import { ThemeCornerOrnaments, ThemeHeadingIcon } from './themes/ThemeOrnaments';
import { ThemeSectionDivider } from './themes/ThemeSectionDivider';
import {
  EDITORIAL_EASE,
  EditorialAudioVisualizer,
  EditorialBroadsheetParallax,
  EditorialEditionReveal,
  EditorialStaggerGroup,
  EditorialStaggerItem,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EmptyState,
  FilterChip,
  SectionHeader,
} from './ui/EditorialPrimitives';
import { VerifiedBadge } from './VerifiedBadge';

export const HomePage: React.FC = () => {
  const {
    siteConfig,
    publishedPosts,
    hasMorePublishedPosts,
    loadMorePublishedPosts,
    categories,
    seriesList,
    weeklyEditions,
    collaborators,
    adminIdentities,
    isAuthorVerified,
    loading,
    navigate,
    setCommandPaletteOpen,
    setBriefingModalOpen,
  } = useSite();
  const { isDataSaverActive } = useDataSaver();
  const { showHoverEffects } = useTheme();
  const { currentTrack, isPlaying: globalAudioPlaying, playTrack } = useMediaPlayer();
  const motionDisabled = useEditorialMotionDisabled();

  const [feedTypeFilter, setFeedTypeFilter] = useState<'all' | PostType>('all');
  const [feedCatFilter, setFeedCatFilter] = useState<string>('all');
  const [quickReadOnly, setQuickReadOnly] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string | null>(null);
  const [catchupDismissed, setCatchupDismissed] = useState(false);
  const [continueDismissed, setContinueDismissed] = useState(false);
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryItem[]>(() => getReadingHistory());
  const [seenPostIds, setSeenPostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('revista_seen_posts_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [hasExpandedFeed, setHasExpandedFeed] = useState(false);
  const [visibleCount, setVisibleCount] = useState(() => (isDataSaverActive ? 6 : 9));

  useEffect(() => {
    if (!hasExpandedFeed) {
      setVisibleCount(isDataSaverActive ? 6 : 9);
    }
  }, [isDataSaverActive, hasExpandedFeed]);

  useEffect(() => {
    return subscribeReadingHistory(() => {
      setReadingHistory(getReadingHistory());
    });
  }, []);

  const continueReadingItems = useMemo(() => {
    if (continueDismissed) return [];
    return readingHistory
      .filter((item) => item.progress >= 3 && item.progress < 95)
      .slice(0, 3);
  }, [readingHistory, continueDismissed]);

  const markPostsAsSeen = (ids: string[]) => {
    setSeenPostIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids])).slice(-200);
      try {
        localStorage.setItem('revista_seen_posts_v1', JSON.stringify(merged));
      } catch {
        // Ignorar si almacenamiento local no está disponible
      }
      return merged;
    });
  };

  const orderedSections = useMemo(() => {
    return [...(siteConfig.homepageSections || [])]
      .filter((s) => s.enabled)
      .sort((a, b) => a.order - b.order);
  }, [siteConfig.homepageSections]);

  const heroPost = useMemo(() => {
    if (siteConfig.heroPostId) {
      const found = publishedPosts.find((p) => p.id === siteConfig.heroPostId);
      if (found) return found;
    }
    return publishedPosts.find((p) => p.featured) || publishedPosts[0] || null;
  }, [publishedPosts, siteConfig.heroPostId]);

  const featuredPosts = useMemo(() => {
    const pinned = (siteConfig.featuredPostIds || [])
      .map((id) => publishedPosts.find((p) => p.id === id))
      .filter((p): p is Post => Boolean(p && p.id !== heroPost?.id));
    if (pinned.length >= 3) return pinned.slice(0, 3);
    const extras = publishedPosts.filter(
      (p) => p.id !== heroPost?.id && !pinned.some((x) => x.id === p.id) && p.featured
    );
    const fallback = publishedPosts.filter(
      (p) => p.id !== heroPost?.id && !pinned.some((x) => x.id === p.id) && !extras.some((x) => x.id === p.id)
    );
    return [...pinned, ...extras, ...fallback].slice(0, 3);
  }, [publishedPosts, siteConfig.featuredPostIds, heroPost]);

  const breakingPosts = useMemo(
    () => publishedPosts.filter((p) => p.breaking).slice(0, 8),
    [publishedPosts]
  );

  const mostReadPosts = useMemo(
    () => [...publishedPosts].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0)).slice(0, 5),
    [publishedPosts]
  );

  const opinionPosts = useMemo(
    () =>
      publishedPosts
        .filter((p) => p.categorySlug === 'opinion' || p.editorialKind === 'opinion' || p.authorOutletType === 'independiente')
        .slice(0, 3),
    [publishedPosts]
  );

  const galleryPosts = useMemo(() => publishedPosts.filter((p) => p.type === 'gallery').slice(0, 3), [publishedPosts]);
  const videoPosts = useMemo(() => publishedPosts.filter((p) => p.type === 'video').slice(0, 3), [publishedPosts]);
  const audioPosts = useMemo(() => publishedPosts.filter((p) => p.type === 'audio').slice(0, 5), [publishedPosts]);

  const regionalHighlightPosts = useMemo(() => {
    const terms = ['tolima', 'ibague', 'ibagué', 'tolimense', 'cultura', 'colombia'];
    return publishedPosts
      .filter((p) => {
        const hay = `${p.categorySlug} ${p.categoryName} ${p.title} ${p.subtitle || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      })
      .slice(0, 3);
  }, [publishedPosts]);

  const directoryCards = useMemo(() => {
    const cards: Array<{
      id: string;
      name: string;
      subtitle: string;
      bio?: string;
      avatarUrl?: string;
      verified: boolean;
      isAdmin: boolean;
    }> = [];

    if (adminIdentities.owner?.showInDirectory !== false) {
      cards.push({
        id: adminIdentities.owner.id,
        name: adminIdentities.owner.name,
        subtitle: adminIdentities.owner.roleTitle || 'Dirección editorial',
        bio: adminIdentities.owner.bio,
        avatarUrl: adminIdentities.owner.avatarUrl,
        verified: true,
        isAdmin: true,
      });
    }
    if (adminIdentities.magazine?.showInDirectory !== false) {
      cards.push({
        id: adminIdentities.magazine.id,
        name: adminIdentities.magazine.name,
        subtitle: adminIdentities.magazine.roleTitle || 'Medio editor',
        bio: adminIdentities.magazine.bio,
        avatarUrl: adminIdentities.magazine.avatarUrl,
        verified: true,
        isAdmin: true,
      });
    }

    const activeCollabs = collaborators
      .filter((c) => c.status === 'active' && c.showInDirectory === true && c.directoryHidden !== true)
      .sort((a, b) => {
        if (Boolean(a.directoryFeatured) !== Boolean(b.directoryFeatured)) {
          return a.directoryFeatured ? -1 : 1;
        }
        const oa = a.directoryOrder ?? 999;
        const ob = b.directoryOrder ?? 999;
        if (oa !== ob) return oa - ob;
        return (b.postCount || 0) - (a.postCount || 0);
      });

    for (const c of activeCollabs) {
      cards.push({
        id: c.uid,
        name: c.name,
        subtitle: c.outletType === 'medio' ? 'Medio colaborador' : 'Periodista independiente',
        bio: c.showBio ? c.bio : undefined,
        avatarUrl: c.showAvatar ? c.avatarUrl : undefined,
        verified: c.status === 'active',
        isAdmin: false,
      });
    }

    return cards.slice(0, 8);
  }, [adminIdentities, collaborators]);

  const missedPosts = useMemo(() => {
    if (catchupDismissed || publishedPosts.length === 0) return [];
    const seenSet = new Set(seenPostIds);
    return publishedPosts.filter((p) => !seenSet.has(p.id)).slice(0, 4);
  }, [publishedPosts, seenPostIds, catchupDismissed]);

  const filteredFeed = useMemo(() => {
    const filtered = publishedPosts.filter((p) => {
      if (feedTypeFilter !== 'all' && p.type !== feedTypeFilter) return false;
      if (feedCatFilter !== 'all' && p.categorySlug !== feedCatFilter) return false;
      if (quickReadOnly && (p.readTimeMinutes || 5) > 4) return false;
      if (regionFilter && !matchesPostRegion(p, regionFilter)) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      if (Boolean(a.pinnedInFeed) !== Boolean(b.pinnedInFeed)) {
        return a.pinnedInFeed ? -1 : 1;
      }
      return 0;
    });
  }, [publishedPosts, feedTypeFilter, feedCatFilter, quickReadOnly, regionFilter]);

  const uiTexts = siteConfig.uiTexts;
  const dailyStripLabel = uiTexts?.dailyStripLabel || 'Edición del día';
  const joinBannerKicker = uiTexts?.joinBannerKicker || 'Red de medios independientes';
  const joinBannerTitle = uiTexts?.joinBannerTitle || 'Periodismo sin censura corporativa';
  const joinBannerSubtitle =
    uiTexts?.joinBannerSubtitle ||
    'Publicamos crónicas, investigaciones y opinión con transparencia editorial y pluralidad crítica.';
  const joinBannerCta = uiTexts?.joinBannerCta || 'Únete como colaborador';

  if (loading && publishedPosts.length === 0) {
    return <EditorialHomeSkeleton />;
  }

  // Portada editorial completa cuando no hay contenido publicado todavía
  if (!loading && publishedPosts.length === 0) {
    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-16 space-y-10 animate-fade-up`}>
        <section className="relative overflow-hidden rounded-md editorial-double-rule-crimson border border-[var(--editorial-border-strong)] bg-gradient-to-br from-[#121213] via-[#1B0B0B] to-[#0B0B0C] text-[#F4F1EA] shadow-2xl tolima-weave-bg">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 px-6 py-12 sm:px-12 sm:py-16 space-y-6 flex flex-col justify-center">
              <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#FCA5A5]">
                Edición en preparación · Desde Flandes, Tolima, para Colombia
              </p>
              <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.96] headline-balance text-white">
                Muy pronto: nueva edición digital
              </h1>
              <p className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-[#FCA5A5]">
                {siteConfig.siteName}
              </p>
              {siteConfig.tagline && (
                <p className="text-base sm:text-lg text-neutral-300 leading-relaxed font-editorial max-w-xl">
                  {siteConfig.tagline}
                </p>
              )}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <EditorialButton size="lg" onClick={() => navigate('/tolima')}>
                  <span>Flandes y Tolima · Voces</span>
                  <ArrowRight className="w-4 h-4" />
                </EditorialButton>
                <EditorialButton
                  size="lg"
                  variant="secondary"
                  onClick={() => navigate('/expedientes')}
                  className="!text-white !border-white/25 hover:!bg-white/10 hover:!border-white/50"
                >
                  <span>Expedientes abiertos</span>
                </EditorialButton>
                <EditorialButton
                  size="lg"
                  variant="secondary"
                  onClick={() => navigate('/ediciones')}
                  className="!text-white !border-white/25 hover:!bg-white/10 hover:!border-white/50"
                >
                  <span>Ediciones</span>
                </EditorialButton>
              </div>
            </div>
            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-neutral-900 border-t lg:border-t-0 lg:border-l border-white/10 overflow-hidden">
              <EditorialImage
                src="/src/assets/images/tolima_andean_horizon_1797036772275.jpg"
                alt="Horizonte del Tolima entre Flandes y la Cordillera Central"
                fallbackTitle={siteConfig.siteName}
                fallbackCategory="Flandes, Tolima"
                width={880}
                height={540}
                priority
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
              <p className="absolute bottom-4 left-4 right-4 font-display text-[11px] font-bold uppercase tracking-widest text-white/90">
                Periodismo independiente desde Flandes, Tolima, para toda Colombia
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Propuesta editorial" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-[var(--editorial-primary)]">
              01 · Reportería documental
            </p>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Investigación y contraste público
            </h2>
            <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
              Seguimiento a contratación, defensa ambiental y políticas públicas con fuentes contrastables y archivo abierto.
            </p>
          </article>
          <article className="rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-[var(--editorial-primary)]">
              02 · Identidad y región
            </p>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Crónicas desde los territorios
            </h2>
            <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
              Memoria cultural, economías campesinas y agenda ciudadana desde las subregiones del Tolima hacia el país.
            </p>
          </article>
          <article className="rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-[var(--editorial-primary)]">
              03 · Canal ciudadano
            </p>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Buzón reservado de pistas
            </h2>
            <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
              ¿Tienes denuncias documentadas o alertas regionales? Compártelas de manera confidencial con nuestra redacción.
            </p>
            <button
              type="button"
              onClick={() => navigate('/buzon-seguro')}
              className="inline-flex items-center gap-1.5 pt-1 font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
            >
              <span>Abrir buzón seguro</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </article>
        </section>
      </main>
    );
  }

  const audioQueue = audioPosts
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

  const renderSection = (section: HomepageSectionConfig) => {
    switch (section.type) {
      case 'hero': {
        if (!heroPost) return null;
        const railPosts = publishedPosts.filter((p) => p.id !== heroPost.id).slice(0, 3);
        const heroIsCollab = collaborators.some((c) => c.uid === heroPost.authorId);
        const heroAuthorTargetId =
          heroPost.authorProfileId ||
          (heroPost.authorIdentityType === 'owner'
            ? 'owner'
            : heroPost.authorIdentityType === 'magazine'
            ? 'magazine'
            : !heroIsCollab &&
              (heroPost.authorName === siteConfig.siteName ||
                heroPost.authorName === adminIdentities.magazine.name)
            ? 'magazine'
            : !heroIsCollab && heroPost.authorName === adminIdentities.owner.name
            ? 'owner'
            : heroPost.authorId);
        const heroVerified = isAuthorVerified(
          heroAuthorTargetId,
          heroPost.authorIdentityType,
          heroPost.authorVerified,
          heroPost.authorName
        );
        const heroKindLabel = getEditorialKindLabel(heroPost.editorialKind);
        const showHeroKind =
          Boolean(heroKindLabel) &&
          !areEditorialLabelsEqual(heroKindLabel, heroPost.categoryName);
        const showHeroSeries =
          Boolean(heroPost.seriesTitle) &&
          !areEditorialLabelsEqual(heroPost.seriesTitle, heroPost.categoryName) &&
          (!showHeroKind || !areEditorialLabelsEqual(heroPost.seriesTitle, heroKindLabel));

        return (
          <section key={section.id} className="space-y-5">
            {/* Primera plana suizo-colombiana: doble filete superior + 12 columnas con divisoria vertical */}
            <div className="rounded-xl editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-[var(--editorial-shadow-sm)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* 8 columnas: Apertura principal monumental */}
                <motion.article
                  initial={motionDisabled ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
                  className={`relative lg:col-span-8 flex flex-col justify-between group editorial-broadsheet-grain ${
                    showHoverEffects ? 'theme-card-hover-glow' : ''
                  }`}
                >
                  <ThemeCornerOrnaments variant="hero" />

                  <div className="p-5 sm:p-7 lg:p-8 pb-4 sm:pb-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.16em]">
                      <span className="text-[var(--editorial-primary)]">Apertura</span>
                      <span aria-hidden="true" className="text-[var(--editorial-muted)]/50">
                        ·
                      </span>
                      <a
                        href={`/categoria/${heroPost.categorySlug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/categoria/${heroPost.categorySlug}`);
                        }}
                        className="text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] hover:underline transition-colors"
                      >
                        {heroPost.categoryName}
                      </a>
                      {showHeroKind && (
                        <>
                          <span aria-hidden="true" className="text-[var(--editorial-muted)]/50">
                            ·
                          </span>
                          <span className="text-[var(--editorial-muted)]">{heroKindLabel}</span>
                        </>
                      )}
                      {showHeroSeries && (
                        <>
                          <span aria-hidden="true" className="text-[var(--editorial-muted)]/50">
                            ·
                          </span>
                          <span className="text-[var(--editorial-ink)]">{heroPost.seriesTitle}</span>
                        </>
                      )}
                    </div>

                    <h1 className="font-display text-[2rem] sm:text-[2.75rem] lg:text-[3.35rem] font-extrabold leading-[0.98] tracking-tight headline-balance text-[var(--editorial-ink)]">
                      <a
                        href={`/articulo/${heroPost.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/articulo/${heroPost.slug}`);
                        }}
                        className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
                      >
                        {heroPost.title}
                      </a>
                    </h1>

                    {heroPost.subtitle && (
                      <p className="text-base sm:text-lg text-[var(--editorial-muted)] leading-relaxed font-editorial max-w-[65ch] line-clamp-3">
                        {heroPost.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="px-5 sm:px-7 lg:px-8">
                    <a
                      href={`/articulo/${heroPost.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/articulo/${heroPost.slug}`);
                      }}
                      className="relative aspect-[16/9] w-full overflow-hidden rounded-sm border border-[var(--editorial-border)] bg-neutral-900 block"
                    >
                      <EditorialBroadsheetParallax range={10} className="w-full h-full">
                        <EditorialImage
                          src={heroPost.coverImage}
                          alt={heroPost.coverAlt || heroPost.title}
                          fallbackTitle={heroPost.title}
                          fallbackCategory={heroPost.categoryName}
                          width={1280}
                          height={720}
                          priority
                          sensitive={heroPost.sensitiveContent}
                          className="w-full h-full object-cover scale-[1.03] transition-transform duration-700 group-hover:scale-[1.055]"
                        />
                      </EditorialBroadsheetParallax>
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />
                      {heroPost.coverCredit && (
                        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xs bg-black/82 text-[11px] text-white font-display tracking-wide">
                          {heroPost.coverCredit}
                        </span>
                      )}
                    </a>
                  </div>

                  <div className="p-5 sm:px-7 lg:px-8 sm:py-5 mt-2 border-t border-[var(--editorial-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--editorial-muted)]">
                      <a
                        href={`/colaborador/${heroAuthorTargetId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/colaborador/${heroAuthorTargetId}`);
                        }}
                        className="inline-flex items-center gap-1.5 font-bold text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] transition-colors"
                      >
                        <span>{heroPost.authorName}</span>
                        {heroVerified && <VerifiedBadge size="xs" />}
                      </a>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateEs(heroPost.publishedAt || heroPost.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-tabular">{heroPost.readTimeMinutes} min de lectura</span>
                    </div>

                    <EditorialButton
                      variant="ink"
                      size="md"
                      onClick={() => navigate(`/articulo/${heroPost.slug}`)}
                      className="w-full sm:w-auto"
                    >
                      <span>{section.ctaLabel || 'Leer completo'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </EditorialButton>
                  </div>
                </motion.article>

                {/* 4 columnas: Despacho del día + llamado editorial separados por filete vertical */}
                <motion.aside
                  initial={motionDisabled ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.38, delay: 0.05, ease: EDITORIAL_EASE }}
                  className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--editorial-border)] flex flex-col justify-between"
                >
                  <div className="flex-1 p-5 sm:p-6 flex flex-col">
                    <div className="flex items-center justify-between border-b-2 border-[var(--editorial-primary)] pb-2.5 mb-2">
                      <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)] flex items-center gap-1.5">
                        <ThemeHeadingIcon />
                        <span>{dailyStripLabel}</span>
                      </h2>
                      <span className="font-tabular text-[11px] font-semibold text-[var(--editorial-muted)] uppercase">
                        {railPosts.length} notas
                      </span>
                    </div>

                    {railPosts.length > 0 ? (
                      <div className="divide-y divide-[var(--editorial-border)] flex-1 flex flex-col justify-between">
                        {railPosts.map((p, idx) => (
                          <ArticleCard
                            key={p.id}
                            post={p}
                            variant="compact"
                            indexLabel={`0${idx + 1}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--editorial-muted)] py-6 font-editorial">
                        Más entregas editoriales en preparación.
                      </p>
                    )}

                    {railPosts.length < 3 && (
                      <div className="mt-4 pt-3 border-t border-[var(--editorial-border)] grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('/tolima')}
                          className="flex items-center justify-between gap-1.5 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] px-3 py-2 text-left text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                        >
                          <span className="truncate">Especial Tolima</span>
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--editorial-primary)]" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/buzon-seguro')}
                          className="flex items-center justify-between gap-1.5 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] px-3 py-2 text-left text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                        >
                          <span className="truncate">Buzón seguro</span>
                          <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--editorial-primary)]" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bloque de vinculación editable integrado a la columna derecha */}
                  <div className="relative overflow-hidden border-t border-[var(--editorial-border)] bg-[#111112] text-white p-5 sm:p-6 space-y-2.5 tolima-weave-bg">
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#FCA5A5]">
                      {joinBannerKicker}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase leading-tight">
                      {joinBannerTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed line-clamp-2 font-editorial">
                      {joinBannerSubtitle}
                    </p>
                    <div className="pt-1.5">
                      <EditorialButton variant="primary" size="md" onClick={() => navigate('/unete')}>
                        <span>{joinBannerCta}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </EditorialButton>
                    </div>
                  </div>
                </motion.aside>
              </div>
            </div>

            {/* Índice panorámico de la edición con Resumen del día y explorador ⌘K */}
            <div className="grid grid-cols-2 lg:grid-cols-12 rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] divide-y sm:divide-y-0 lg:divide-x divide-[var(--editorial-border)] overflow-hidden">
              <div className="lg:col-span-2 px-4 py-3.5 space-y-0.5">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Entregas
                </p>
                <p className="font-display text-2xl font-extrabold font-tabular text-[var(--editorial-ink)] leading-none">
                  {publishedPosts.length}
                </p>
              </div>
              <div className="lg:col-span-2 px-4 py-3.5 space-y-0.5 border-l sm:border-l-0 border-[var(--editorial-border)]">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Voces activas
                </p>
                <p className="font-display text-2xl font-extrabold font-tabular text-[var(--editorial-ink)] leading-none">
                  {directoryCards.length}
                </p>
              </div>
              <div className="col-span-2 lg:col-span-3 px-4 py-3.5 flex flex-col justify-between">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Síntesis con audio
                </p>
                <button
                  type="button"
                  onClick={() => setBriefingModalOpen(true)}
                  className="inline-flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer text-left transition-colors"
                >
                  <Clock className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Resumen del día · 2 min</span>
                </button>
              </div>
              <div className="lg:col-span-2 px-4 py-3.5 flex flex-col justify-between">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Archivo rápido
                </p>
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold uppercase tracking-wider text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer text-left transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Explorar</span>
                  <kbd className="hidden xl:inline font-tabular text-[10px] px-1.5 py-0.5 rounded-xs border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]">
                    ⌘K
                  </kbd>
                </button>
              </div>
              <div className="lg:col-span-3 px-4 py-3.5 flex flex-col justify-between border-l sm:border-l-0 border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)]">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Participación ciudadana
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/buzon-seguro')}
                  className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer text-left"
                >
                  <span>Buzón seguro</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        );
      }

      case 'breaking': {
        if (breakingPosts.length === 0) return null;
        const shouldMarquee = breakingPosts.length >= 3 && !isDataSaverActive;
        return (
          <section
            key={section.id}
            aria-label={section.title || 'Última hora'}
            className="min-h-[46px] rounded-sm border border-[var(--editorial-primary)]/50 bg-[#111112] text-white overflow-hidden flex items-stretch"
          >
            <span className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 bg-[var(--editorial-primary)] text-white font-display text-xs font-extrabold uppercase tracking-widest shrink-0">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{section.title || 'Última hora'}</span>
            </span>
            {shouldMarquee ? (
              <div className="flex-1 overflow-hidden flex items-center">
                <div className="animate-marquee-ticker py-2">
                  {[...breakingPosts, ...breakingPosts].map((post, idx) => (
                    <a
                      key={`${post.id}_${idx}`}
                      href={`/articulo/${post.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/articulo/${post.slug}`);
                      }}
                      className="inline-flex items-center gap-2.5 px-5 text-xs sm:text-sm font-display font-semibold hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
                    >
                      <span className="text-[#FCA5A5] uppercase font-bold">{post.categoryName}</span>
                      <span>{post.title}</span>
                      <span aria-hidden="true" className="text-[var(--editorial-primary)]/70 text-[10px]">
                        ◆
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 overflow-x-auto">
                {breakingPosts.map((post, idx) => (
                  <React.Fragment key={post.id}>
                    <a
                      href={`/articulo/${post.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/articulo/${post.slug}`);
                      }}
                      className="inline-flex items-center gap-2 text-xs sm:text-sm font-display font-semibold hover:text-[#FCA5A5] transition-colors whitespace-nowrap"
                    >
                      <span className="text-[#FCA5A5] uppercase font-bold">{post.categoryName}</span>
                      <span>{post.title}</span>
                    </a>
                    {idx < breakingPosts.length - 1 && (
                      <span aria-hidden="true" className="text-neutral-600">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'featured': {
        if (featuredPosts.length === 0) return null;
        const [firstFeatured, ...restFeatured] = featuredPosts;
        const leadColClass =
          restFeatured.length === 0
            ? 'md:col-span-2 lg:col-span-12'
            : restFeatured.length === 1
            ? 'md:col-span-1 lg:col-span-7'
            : 'md:col-span-2 lg:col-span-6';
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Selección de portada"
              title={section.title || 'Destacados'}
              subtitle={section.subtitle}
              ornament={<ThemeHeadingIcon />}
            />

            <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
              {firstFeatured && (
                <EditorialStaggerItem className={leadColClass}>
                  <ArticleCard post={firstFeatured} variant="featured_lead" />
                </EditorialStaggerItem>
              )}
              {restFeatured.slice(0, 2).map((post) => (
                <EditorialStaggerItem
                  key={post.id}
                  className={restFeatured.length === 1 ? 'lg:col-span-5' : 'lg:col-span-3'}
                >
                  <ArticleCard post={post} />
                </EditorialStaggerItem>
              ))}
            </EditorialStaggerGroup>
          </EditorialEditionReveal>
        );
      }

      case 'most_read': {
        if (mostReadPosts.length === 0) return null;
        const [topRead, ...otherRead] = mostReadPosts;
        return (
          <EditorialEditionReveal key={section.id} className="editorial-rule-top pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {topRead && (
                <article
                  className={`lg:col-span-7 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden hover:border-[var(--editorial-primary)]/60 transition-all duration-200 flex flex-col sm:flex-row group ${
                    showHoverEffects ? 'theme-card-hover-glow' : ''
                  }`}
                >
                  <a
                    href={`/articulo/${topRead.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/articulo/${topRead.slug}`);
                    }}
                    className="sm:w-5/12 aspect-[16/10] sm:aspect-auto shrink-0 bg-neutral-900 overflow-hidden block relative"
                  >
                    <EditorialImage
                      src={topRead.coverImage}
                      alt={topRead.coverAlt || topRead.title}
                      fallbackTitle={topRead.title}
                      fallbackCategory={topRead.categoryName}
                      width={700}
                      height={525}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </a>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-3 sm:border-l border-[var(--editorial-border)]">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                        <span className="font-tabular">#01 Más leída</span>
                        <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                          ·
                        </span>
                        <span className="text-[var(--editorial-muted)]">{topRead.categoryName}</span>
                      </div>
                      <h3 className="font-display text-2xl sm:text-[1.75rem] font-extrabold leading-tight headline-balance text-[var(--editorial-ink)]">
                        <a
                          href={`/articulo/${topRead.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/articulo/${topRead.slug}`);
                          }}
                          className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
                        >
                          {topRead.title}
                        </a>
                      </h3>
                      {topRead.subtitle && (
                        <p className="text-sm text-[var(--editorial-muted)] line-clamp-3 font-editorial">
                          {topRead.subtitle}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-[var(--editorial-border)] flex items-center justify-between text-xs text-[var(--editorial-muted)]">
                      <span className="font-semibold text-[var(--editorial-ink)]">{topRead.authorName}</span>
                      <span className="font-tabular font-semibold">
                        {(topRead.viewCount || 0).toLocaleString('es-CO')} lecturas
                      </span>
                    </div>
                  </div>
                </article>
              )}

              <aside className="lg:col-span-5 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between border-b-2 border-[var(--editorial-primary)] pb-2.5 mb-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
                    <h2 className="font-display text-lg font-extrabold uppercase tracking-tight flex items-center gap-1.5 text-[var(--editorial-ink)]">
                      <span>{section.title}</span>
                      <ThemeHeadingIcon />
                    </h2>
                  </div>
                  {section.subtitle && (
                    <span className="text-[11px] text-[var(--editorial-muted)] hidden sm:inline">
                      {section.subtitle}
                    </span>
                  )}
                </div>
                <ol className="divide-y divide-[var(--editorial-border)] flex-1 flex flex-col justify-between">
                  {(otherRead.length > 0 ? otherRead : mostReadPosts).map((post, idx) => {
                    const rank = otherRead.length > 0 ? idx + 2 : idx + 1;
                    return (
                      <li
                        key={post.id}
                        className="group py-2.5 first:pt-1 last:pb-1 flex items-start gap-3"
                      >
                        <span className="font-display text-2xl font-extrabold text-[var(--editorial-primary)] font-tabular leading-none pt-0.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                          0{rank}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                            {post.categoryName} · {(post.viewCount || 0).toLocaleString('es-CO')} lecturas
                          </p>
                          <h3 className="font-display text-base sm:text-[17px] font-bold leading-snug line-clamp-2 mt-0.5 text-[var(--editorial-ink)]">
                            <a
                              href={`/articulo/${post.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/articulo/${post.slug}`);
                              }}
                              className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
                            >
                              {post.title}
                            </a>
                          </h3>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </aside>
            </div>
          </EditorialEditionReveal>
        );
      }

      case 'opinion': {
        if (opinionPosts.length === 0) return null;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Voces y análisis"
              title={section.title || 'Opinión'}
              subtitle={section.subtitle}
              ornament={<ThemeHeadingIcon />}
              action={
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/categoria/opinion')}
                  className="text-[var(--editorial-primary)]"
                >
                  <span>{section.ctaLabel || 'Ver todas las columnas'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </EditorialButton>
              }
            />
            <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {opinionPosts.map((post) => (
                <EditorialStaggerItem key={post.id}>
                  <ArticleCard post={post} variant="opinion" />
                </EditorialStaggerItem>
              ))}
            </EditorialStaggerGroup>
          </EditorialEditionReveal>
        );
      }

      case 'series': {
        if (seriesList.length === 0) return null;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Investigación por entregas"
              title={section.title || 'Especiales'}
              subtitle={section.subtitle}
              ornament={<ThemeHeadingIcon />}
            />
            <div className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory">
              {seriesList.map((ser) => (
                <article
                  key={ser.id}
                  onClick={() => navigate(`/serie/${ser.slug}`)}
                  className="w-[290px] sm:w-[320px] shrink-0 snap-start group cursor-pointer rounded-md border border-neutral-800 bg-[#111112] text-white overflow-hidden hover:border-[var(--editorial-primary)]/70 hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
                >
                  <div className="aspect-[16/10] overflow-hidden shrink-0">
                    <EditorialImage
                      src={ser.coverImage}
                      alt={ser.title}
                      fallbackTitle={ser.title}
                      fallbackCategory="Especial seriado"
                      width={640}
                      height={400}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[#FCA5A5]">
                        Especial seriado
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold leading-tight line-clamp-2 group-hover:text-[#FCA5A5] transition-colors">
                        {ser.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-neutral-300 line-clamp-3 leading-relaxed">
                        {ser.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-white pt-2 border-t border-white/10 group-hover:text-[#FCA5A5] transition-colors">
                      <span>{section.ctaLabel || 'Explorar dossier'}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </EditorialEditionReveal>
        );
      }

      case 'galleries': {
        if (galleryPosts.length === 0) return null;
        const [leadGallery, ...sideGalleries] = galleryPosts;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Mirada documental"
              title={section.title || 'Fotoperiodismo'}
              subtitle={section.subtitle}
              ornament={<Camera className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />}
              action={
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/categoria/fotografia')}
                  className="text-[var(--editorial-primary)]"
                >
                  <span>{section.ctaLabel || 'Más fotografía'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </EditorialButton>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {leadGallery && (
                <div className={sideGalleries.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}>
                  <ArticleCard post={leadGallery} variant="featured_lead" />
                </div>
              )}
              {sideGalleries.length > 0 && (
                <div className="md:col-span-5 grid grid-cols-1 gap-5">
                  {sideGalleries.map((post) => (
                    <ArticleCard key={post.id} post={post} variant="horizontal" />
                  ))}
                </div>
              )}
            </div>
          </EditorialEditionReveal>
        );
      }

      case 'videos': {
        if (videoPosts.length === 0) return null;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Audiovisual"
              title={section.title || 'Video'}
              subtitle={section.subtitle}
              ornament={<Play className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />}
              action={
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/categoria/video')}
                  className="text-[var(--editorial-primary)]"
                >
                  <span>{section.ctaLabel || 'Más videos'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </EditorialButton>
              }
            />
            <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {videoPosts.map((post) => (
                <EditorialStaggerItem key={post.id}>
                  <ArticleCard post={post} variant="video" />
                </EditorialStaggerItem>
              ))}
            </EditorialStaggerGroup>
          </EditorialEditionReveal>
        );
      }

      case 'audio': {
        if (audioPosts.length === 0) return null;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Periodismo sonoro"
              title={section.title || 'Audio y Pódcast'}
              subtitle={section.subtitle}
              ornament={<Headphones className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />}
              action={
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/categoria/audio-y-podcast')}
                  className="text-[var(--editorial-primary)]"
                >
                  <span>{section.ctaLabel || 'Todos los pódcasts'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </EditorialButton>
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-4 relative rounded-md border border-neutral-800 bg-[#111112] text-white overflow-hidden flex flex-col justify-between min-h-[220px]">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <EditorialImage
                    src="/src/assets/images/radio_podcast_session_1797036772531.jpg"
                    alt="Cabina de radio y pódcast editorial"
                    fallbackTitle="Estudio sonoro"
                    fallbackCategory="Pódcast"
                    width={640}
                    height={360}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111112] via-transparent to-transparent" />
                </div>
                <div className="p-5 space-y-3">
                  <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[#FCA5A5]">
                    Archivo sonoro · {audioPosts.length} {audioPosts.length === 1 ? 'episodio' : 'episodios'}
                  </p>
                  <p className="font-editorial text-sm text-neutral-300 leading-relaxed">
                    Crónicas habladas, mesas de análisis y voces territoriales para escuchar mientras navegas toda la revista.
                  </p>
                  {audioQueue[0] && (
                    <EditorialButton
                      size="sm"
                      variant="primary"
                      onClick={() => playTrack(audioQueue[0], audioQueue)}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Escuchar último episodio</span>
                    </EditorialButton>
                  )}
                </div>
              </div>

              <div className="lg:col-span-8 rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] divide-y divide-[var(--editorial-border)] overflow-hidden">
              {audioPosts.map((post, idx) => {
                const mediaSrc = sanitizeExternalUrl(post.mediaUrl || '');
                const isActiveTrack = currentTrack?.postId === post.id;
                const isThisPlaying = isActiveTrack && globalAudioPlaying;
                return (
                  <article
                    key={post.id}
                    className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isActiveTrack
                        ? 'bg-[var(--editorial-primary)]/[0.06]'
                        : 'hover:bg-[var(--editorial-surface-subtle)]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <span className="hidden sm:inline-block font-tabular text-xs font-bold text-[var(--editorial-muted)] w-5 shrink-0">
                        0{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!mediaSrc) {
                            navigate(`/articulo/${post.slug}`);
                            return;
                          }
                          playTrack(
                            {
                              postId: post.id,
                              title: post.title,
                              slug: post.slug,
                              authorName: post.authorName,
                              mediaUrl: mediaSrc,
                              coverImage: post.coverImage,
                              seasonNumber: post.seasonNumber,
                              episodeNumber: post.episodeNumber,
                            },
                            audioQueue
                          );
                        }}
                        aria-label={isThisPlaying ? `Pausar ${post.title}` : `Reproducir ${post.title}`}
                        className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center cursor-pointer transition-all shadow-xs ${
                          isThisPlaying
                            ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] scale-105'
                            : 'bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white hover:scale-105'
                        }`}
                      >
                        {isThisPlaying ? (
                          <Pause className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5 fill-current" aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                          <span>{post.categoryName}</span>
                          {post.seasonNumber && (
                            <>
                              <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                                ·
                              </span>
                              <span className="font-tabular">T{post.seasonNumber}</span>
                            </>
                          )}
                          {post.episodeNumber && (
                            <>
                              <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                                ·
                              </span>
                              <span className="font-tabular">Ep. {post.episodeNumber}</span>
                            </>
                          )}
                          {post.mediaDurationLabel && (
                            <>
                              <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                                ·
                              </span>
                              <span className="font-tabular text-[var(--editorial-muted)]">
                                {post.mediaDurationLabel}
                              </span>
                            </>
                          )}
                          {isThisPlaying && (
                            <span
                              aria-label="Reproduciendo"
                              className="inline-flex items-center gap-1 text-[var(--editorial-primary)] ml-1"
                            >
                              <EditorialAudioVisualizer playing={isThisPlaying} bars={4} className="h-3" />
                              <span className="text-[10px]">Al aire</span>
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-bold leading-snug line-clamp-1 text-[var(--editorial-ink)]">
                          <a
                            href={`/articulo/${post.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/articulo/${post.slug}`);
                            }}
                            className="hover:text-[var(--editorial-primary)] transition-colors"
                          >
                            {post.title}
                          </a>
                        </h3>
                        <p className="text-xs text-[var(--editorial-muted)] truncate">
                          {post.authorName} · {formatDateEs(post.publishedAt || post.createdAt)}
                        </p>
                      </div>
                    </div>

                    <EditorialButton
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/articulo/${post.slug}`)}
                      className="self-start sm:self-center shrink-0"
                    >
                      <span>Escuchar nota</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </EditorialButton>
                  </article>
                );
              })}
              </div>
            </div>
          </EditorialEditionReveal>
        );
      }

      case 'collaborators': {
        if (directoryCards.length === 0) return null;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 editorial-rule-top pt-8">
            <SectionHeader
              kicker="Red colaborativa"
              title={section.title || 'Conozcan a nuestros colaboradores'}
              subtitle={section.subtitle}
              ornament={<Users className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />}
              action={
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/colaboradores')}
                  className="text-[var(--editorial-primary)]"
                >
                  <span>{section.ctaLabel || 'Ver directorio completo'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </EditorialButton>
              }
            />

            <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
              {directoryCards.map((item) => (
                <article
                  key={item.id}
                  onClick={() => navigate(`/colaborador/${item.id}`)}
                  className="w-[265px] sm:w-[290px] shrink-0 snap-start cursor-pointer rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 flex items-start gap-3.5 hover:border-[var(--editorial-primary)]/60 hover:-translate-y-0.5 transition-all duration-200 group"
                >
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-neutral-900 text-white shrink-0 flex items-center justify-center font-display text-lg font-extrabold uppercase ring-2 ring-[var(--editorial-primary)]/20 group-hover:ring-[var(--editorial-primary)]/50 transition-all">
                    {item.avatarUrl ? (
                      <EditorialImage
                        src={item.avatarUrl}
                        alt={item.name}
                        fallbackTitle={item.name}
                        fallbackCategory={item.subtitle}
                        width={96}
                        height={96}
                        allowInDataSaver
                      />
                    ) : (
                      item.name.slice(0, 1)
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[10px] font-display font-bold uppercase tracking-widest text-[var(--editorial-primary)] truncate">
                      {item.subtitle}
                    </p>
                    <h3 className="font-display text-lg font-extrabold uppercase tracking-tight flex items-center gap-1.5 text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                      <span className="truncate">{item.name}</span>
                      {item.verified && <VerifiedBadge size="xs" />}
                    </h3>
                    {item.bio && (
                      <p className="text-xs text-[var(--editorial-muted)] line-clamp-2 leading-relaxed">
                        {item.bio}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </EditorialEditionReveal>
        );
      }

      case 'categories_feed': {
        if (publishedPosts.length === 0) return null;
        const canLoadMore = visibleCount < filteredFeed.length || hasMorePublishedPosts;
        return (
          <EditorialEditionReveal key={section.id} className="space-y-6 pt-8 editorial-rule-top">
            <SectionHeader
              kicker="Archivo abierto"
              title={section.title || 'Todas las publicaciones'}
              subtitle={section.subtitle}
              ornament={<ThemeHeadingIcon />}
              action={
                <select
                  aria-label="Filtrar por categoría"
                  value={feedCatFilter}
                  onChange={(e) => setFeedCatFilter(e.target.value)}
                  className="px-4 py-2 min-h-[40px] rounded-sm border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus:outline-none focus:border-[var(--editorial-primary)]"
                >
                  <option value="all">Todas las categorías</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              }
            />

            {/* Chips de formato y filtros rápidos */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'Todo'],
                  ['article', 'Artículos'],
                  ['gallery', 'Galerías'],
                  ['video', 'Video'],
                  ['audio', 'Audio'],
                  ['infographic', 'Infografías'],
                  ['document', 'Documentos'],
                ] as const
              ).map(([val, label]) => (
                <FilterChip
                  key={val}
                  active={feedTypeFilter === val}
                  onClick={() => setFeedTypeFilter(val)}
                >
                  {label}
                </FilterChip>
              ))}
              <FilterChip
                active={quickReadOnly}
                onClick={() => setQuickReadOnly((v) => !v)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>Lectura rápida ≤ 4 min</span>
                </span>
              </FilterChip>
              {regionFilter && (
                <FilterChip active onClick={() => setRegionFilter(null)}>
                  <span>Región: {regionFilter} ×</span>
                </FilterChip>
              )}
            </div>

            {filteredFeed.length === 0 ? (
              <EmptyState
                icon={<Newspaper className="w-6 h-6" />}
                kicker="Sin coincidencias"
                title="No encontramos entregas con estos filtros"
                description="Prueba seleccionando otro formato, quitando el filtro territorial o volviendo a mostrar todas las categorías del archivo."
                action={
                  <EditorialButton
                    variant="secondary"
                    onClick={() => {
                      setFeedTypeFilter('all');
                      setFeedCatFilter('all');
                      setQuickReadOnly(false);
                      setRegionFilter(null);
                    }}
                  >
                    Limpiar filtros
                  </EditorialButton>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                  {filteredFeed.slice(0, visibleCount).map((post) => (
                    <ArticleCard key={post.id} post={post} />
                  ))}
                </div>

                {canLoadMore && (
                  <div className="text-center pt-4">
                    <EditorialButton
                      variant="secondary"
                      size="lg"
                      onClick={() => {
                        setHasExpandedFeed(true);
                        const nextVisible = visibleCount + 6;
                        setVisibleCount(nextVisible);
                        if (nextVisible >= filteredFeed.length && hasMorePublishedPosts) {
                          loadMorePublishedPosts();
                        }
                      }}
                    >
                      <span>{section.ctaLabel || 'Cargar más publicaciones'}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </EditorialButton>
                  </div>
                )}
              </>
            )}
          </EditorialEditionReveal>
        );
      }

      default:
        return null;
    }
  };

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-6 sm:py-10 space-y-12 sm:space-y-14`}>
      {orderedSections.map((sec, idx) => {
        if (sec.type === 'categories_feed') {
          return (
            <React.Fragment key={sec.id}>
              {idx > 0 && <ThemeSectionDivider />}
              {/* Vitrina regional: Tolima, Colombia, Cultura, Opinión y Multimedia */}
              <EditorialEditionReveal>
                <section className="tolima-weave-bg editorial-broadsheet-grain rounded-md border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] overflow-hidden">
                  <TricolorHairline />
                  <div className="p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                      <div className="space-y-2 max-w-2xl">
                        <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
                          Identidad territorial · Desde Flandes, Tolima, para Colombia
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight flex items-center gap-2 text-[var(--editorial-ink)]">
                          <ThemeHeadingIcon />
                          <span>Flandes y el Tolima: territorio y memoria</span>
                        </h2>
                        <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
                          Cobertura con pruebas, testimonios de los 47 municipios y memoria sonora desde Flandes a orillas del río Magdalena hacia todo el país.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <EditorialButton variant="primary" size="md" onClick={() => navigate('/tolima')}>
                          <span>Voces del territorio</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </EditorialButton>
                        {(
                          [
                            ['/categoria/colombia', 'Colombia'],
                            ['/categoria/cultura', 'Cultura'],
                            ['/categoria/opinion', 'Opinión'],
                            ['/categoria/video', 'Multimedia'],
                          ] as const
                        ).map(([path, label]) => (
                          <FilterChip key={path} onClick={() => navigate(path)}>
                            {label}
                          </FilterChip>
                        ))}
                      </div>
                    </div>

                    {regionalHighlightPosts.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                        {regionalHighlightPosts.map((post) => (
                          <ArticleCard key={post.id} post={post} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-sm text-[var(--editorial-muted)]">
                          Explora nuestra ruta especial del departamento: música tradicional, gastronomía tolimense y periodismo territorial.
                        </p>
                        <EditorialButton
                          variant="secondary"
                          size="md"
                          onClick={() => navigate('/tolima')}
                          className="shrink-0"
                        >
                          <span>Visitar página Tolima</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </EditorialButton>
                      </div>
                    )}

                    <TolimaColombiaMap
                      compact
                      posts={publishedPosts}
                      selectedRegion={regionFilter}
                      onSelectRegion={(reg) => setRegionFilter(reg)}
                    />
                  </div>
                </section>
              </EditorialEditionReveal>

              <ThemeSectionDivider />
              {renderSection(sec)}
            </React.Fragment>
          );
        }
        if (idx === 0) {
          return (
            <React.Fragment key={sec.id}>
              {/* Cinta de Continuar leyendo (memoria local en tiempo real) */}
              <AnimatePresence>
                {continueReadingItems.length > 0 && (
                  <motion.section
                    key="continue-reading-strip"
                    initial={motionDisabled ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={motionDisabled ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                    aria-label="Continuar leyendo"
                    className="rounded-md editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--editorial-border)] pb-2.5">
                      <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.15em]">
                        <BookOpen className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                        <span className="text-[var(--editorial-primary)]">Continuar leyendo</span>
                        <span aria-hidden="true" className="text-[var(--editorial-muted)]/55">
                          ·
                        </span>
                        <span className="text-[var(--editorial-muted)] font-tabular">
                          Retoma donde quedaste
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate('/favoritos')}
                          className="inline-flex items-center gap-1 text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                        >
                          <span>Ver historial</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Ocultar cinta de continuar leyendo"
                          onClick={() => setContinueDismissed(true)}
                          className="w-7 h-7 flex items-center justify-center rounded-sm text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {continueReadingItems.map((item) => (
                        <a
                          key={item.postId}
                          href={`/articulo/${item.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/articulo/${item.slug}`);
                          }}
                          className="group rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3 space-y-2 hover:border-[var(--editorial-primary)] transition-colors block"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-wider">
                            <span className="text-[var(--editorial-primary)] truncate">
                              {item.categoryName}
                            </span>
                            <span className="font-tabular text-[var(--editorial-muted)] shrink-0">
                              {item.progress}% leído
                            </span>
                          </div>
                          <p className="font-display text-sm font-bold leading-snug text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] line-clamp-1 transition-colors">
                            {item.title}
                          </p>
                          <div className="h-[3px] w-full bg-[var(--editorial-border)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--editorial-primary)] transition-all"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        </a>
                      ))}
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {missedPosts.length > 0 && (
                  <motion.section
                    key="missed-posts-banner"
                    initial={motionDisabled ? false : { opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={motionDisabled ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    aria-label="Lo que te perdiste"
                    className="rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 sm:p-5 space-y-3 editorial-broadsheet-grain"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.15em]">
                        <span className="text-[var(--editorial-primary)]">Lo que te perdiste</span>
                        <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                          ·
                        </span>
                        <span className="font-tabular text-[var(--editorial-muted)]">
                          {missedPosts.length} entregas recientes sin revisar
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => markPostsAsSeen(publishedPosts.map((p) => p.id))}
                          className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-sm border border-[var(--editorial-border-strong)] hover:border-[var(--editorial-primary)] text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] cursor-pointer transition-colors"
                        >
                          <CheckCheck className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                          <span>Marcar al día</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Ocultar resumen de novedades"
                          onClick={() => setCatchupDismissed(true)}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-sm text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {missedPosts.map((post) => (
                        <a
                          key={post.id}
                          href={`/articulo/${post.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            markPostsAsSeen([post.id]);
                            navigate(`/articulo/${post.slug}`);
                          }}
                          className="group rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3 space-y-1 hover:border-[var(--editorial-primary)] transition-colors block"
                        >
                          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-primary)] truncate">
                            {post.categoryName} · {post.readTimeMinutes} min
                          </p>
                          <p className="font-display text-sm font-bold leading-snug text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] line-clamp-2 transition-colors">
                            {post.title}
                          </p>
                        </a>
                      ))}
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
              {renderSection(sec)}

              {/* Protagonismo editorial en portada: Expedientes abiertos, Voces del territorio y Portada de la semana */}
              <EditorialEditionReveal className="space-y-6 editorial-rule-top pt-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Expedientes abiertos */}
                  <section
                    aria-label="Expedientes abiertos"
                    className="lg:col-span-7 rounded-xl editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-7 flex flex-col justify-between gap-5 shadow-[var(--editorial-shadow-sm)]"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--editorial-border)] pb-3">
                        <div>
                          <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)] flex items-center gap-1.5">
                            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Seguimiento documentado · La otra versión</span>
                          </p>
                          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                            Expedientes abiertos
                          </h2>
                        </div>
                        <EditorialButton
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate('/expedientes')}
                        >
                          <span>Todos los casos</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </EditorialButton>
                      </div>

                      {seriesList.length > 0 ? (
                        <div className="divide-y divide-[var(--editorial-border)]">
                          {seriesList.slice(0, 3).map((exp) => {
                            const wait = computeDaysWithoutResponse(
                              exp.questionsSentAt,
                              exp.responseReceivedAt
                            );
                            const statusLabel =
                              exp.caseStatus === 'answered'
                                ? 'Respondido'
                                : exp.caseStatus === 'closed'
                                ? 'Cerrado'
                                : 'Abierto';
                            return (
                              <a
                                key={exp.id}
                                href={`/expediente/${exp.slug}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  navigate(`/expediente/${exp.slug}`);
                                }}
                                className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 group block"
                              >
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-display font-bold uppercase tracking-wider">
                                    <span className="text-[var(--editorial-primary)]">{statusLabel}</span>
                                    {exp.subjectEntity && (
                                      <>
                                        <span aria-hidden="true" className="text-[var(--editorial-muted)]">·</span>
                                        <span className="text-[var(--editorial-muted)] truncate">
                                          {exp.subjectEntity}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <h3 className="font-display text-lg font-extrabold leading-snug text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                                    {exp.title}
                                  </h3>
                                </div>
                                {wait.active && (
                                  <span
                                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm font-tabular text-xs font-extrabold uppercase tracking-wider border ${
                                      wait.stopped
                                        ? 'border-emerald-600/35 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                                        : 'border-[var(--editorial-primary)]/40 bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
                                    }`}
                                  >
                                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>
                                      {wait.stopped
                                        ? `Respondió en ${wait.days}d`
                                        : `${wait.days} días sin respuesta`}
                                    </span>
                                  </span>
                                )}
                              </a>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="font-editorial text-sm text-[var(--editorial-muted)] leading-relaxed">
                          Cada expediente reúne línea de tiempo, documentos públicos, artículos relacionados y el contador en vivo de «Días sin respuesta» frente a las entidades consultadas.
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[var(--editorial-border)] flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-editorial text-[var(--editorial-muted)]">
                        Periodismo independiente con pruebas desde Flandes, Tolima.
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('/expedientes')}
                        className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
                      >
                        <span>Abrir archivo de expedientes</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </section>

                  {/* Columna derecha: Portada de la semana (si existe) + Voces del territorio */}
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    {weeklyEditions[0] ? (
                      <a
                        href={`/edicion/${weeklyEditions[0].slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/edicion/${weeklyEditions[0].slug}`);
                        }}
                        className="group rounded-xl overflow-hidden border border-[var(--editorial-border)] hover:border-[var(--editorial-border-strong)] transition-colors flex flex-col flex-1 shadow-[var(--editorial-shadow-sm)]"
                      >
                        <TypographicCover
                          variant="edition"
                          compact
                          editionNumber={weeklyEditions[0].editionNumber}
                          kicker="Portada de la semana"
                          headline={weeklyEditions[0].headline}
                          dateLabel={
                            weeklyEditions[0].dateLabel ||
                            formatIsoDateEs(weeklyEditions[0].publishedDate)
                          }
                          siteName={siteConfig.siteName}
                          logoUrl={siteConfig.logoUrl}
                          themeStyle={weeklyEditions[0].themeStyle || 'ink'}
                          className="min-h-[210px] flex-1"
                        />
                        <div className="px-4 py-2.5 bg-[var(--editorial-surface)] border-t border-[var(--editorial-border)] flex items-center justify-between text-xs font-display font-bold uppercase tracking-wider">
                          <span className="text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                            Abrir edición N.º {String(weeklyEditions[0].editionNumber).padStart(3, '0')} y archivo
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                        </div>
                      </a>
                    ) : null}

                    <section
                      aria-label="Voces del territorio"
                      className="rounded-xl border border-white/10 bg-[#0E0E11] text-[#F4F1EA] p-5 sm:p-7 space-y-3 flex flex-col justify-between flex-1"
                    >
                      <div className="space-y-2">
                        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FACC15] flex items-center gap-1.5">
                          <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Flandes y los 47 municipios del Tolima</span>
                        </p>
                        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-white leading-tight">
                          Voces del territorio
                        </h2>
                        <p className="font-editorial text-sm text-neutral-300 leading-relaxed">
                          Envía un testimonio en texto o audio desde tu municipio, con opción de reservar tu nombre. Todo pasa por revisión editorial previa.
                        </p>
                      </div>
                      <div className="pt-1 flex flex-wrap items-center gap-2.5">
                        <EditorialButton
                          variant="primary"
                          size="md"
                          onClick={() => navigate('/tolima')}
                        >
                          <span>Participar o escuchar voces</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </EditorialButton>
                        {!weeklyEditions[0] && (
                          <button
                            type="button"
                            onClick={() => navigate('/ediciones')}
                            className="px-4 py-2 min-h-[38px] rounded-lg border border-white/20 text-white hover:bg-white/10 font-display text-[12.5px] font-semibold tracking-[0.03em] cursor-pointer transition-colors"
                          >
                            Ediciones
                          </button>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </EditorialEditionReveal>

              <PersonalFeedSection />
            </React.Fragment>
          );
        }
        return (
          <React.Fragment key={sec.id}>
            {idx > 0 && idx % 2 === 0 && <ThemeSectionDivider />}
            {renderSection(sec)}
          </React.Fragment>
        );
      })}
    </main>
  );
};
