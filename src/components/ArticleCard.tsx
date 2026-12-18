import React from 'react';
import {
  Bookmark,
  Camera,
  FileSpreadsheet,
  FileText,
  Headphones,
  Pin,
  Play,
  Quote,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useTheme } from '../context/ThemeContext';
import { areEditorialLabelsEqual, formatDateEs, getEditorialKindLabel } from '../lib/utils';
import { Post } from '../types/editorial';
import { EditorialImage } from './EditorialImage';
import { ThemeCardRibbon } from './themes/ThemeOrnaments';
import { VerifiedBadge } from './VerifiedBadge';

interface ArticleCardProps {
  post: Post;
  variant?: 'standard' | 'compact' | 'horizontal' | 'opinion' | 'featured_lead' | 'video';
  indexLabel?: string;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  post,
  variant = 'standard',
  indexLabel,
}) => {
  const { navigate, setAuthModalOpen, isAuthorVerified, collaborators, siteConfig, adminIdentities } =
    useSite();
  const { showHoverEffects } = useTheme();
  const { firebaseUser, bookmarks, toggleBookmark } = useAuth();
  const isSaved = bookmarks.some((b) => b.postId === post.id);
  const isCollabUid = collaborators.some((c) => c.uid === post.authorId);
  const authorTargetId =
    post.authorProfileId ||
    (post.authorIdentityType === 'owner'
      ? 'owner'
      : post.authorIdentityType === 'magazine'
      ? 'magazine'
      : !isCollabUid &&
        (post.authorName === siteConfig.siteName || post.authorName === adminIdentities.magazine.name)
      ? 'magazine'
      : !isCollabUid && post.authorName === adminIdentities.owner.name
      ? 'owner'
      : post.authorId);
  const verified = isAuthorVerified(
    authorTargetId,
    post.authorIdentityType,
    post.authorVerified,
    post.authorName
  );

  const handleOpen = () => navigate(`/articulo/${post.slug}`);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await toggleBookmark(post);
    } catch {
      // Handled in AuthContext
    }
  };

  const formatLabel =
    post.type === 'gallery'
      ? 'Galería'
      : post.type === 'video'
      ? 'Video'
      : post.type === 'audio'
      ? 'Pódcast'
      : post.type === 'infographic'
      ? 'Infografía'
      : post.type === 'document'
      ? 'Documento'
      : post.type === 'livestream'
      ? 'Archivo'
      : null;

  const FormatIcon =
    post.type === 'gallery'
      ? Camera
      : post.type === 'video'
      ? Play
      : post.type === 'audio'
      ? Headphones
      : post.type === 'infographic'
      ? FileSpreadsheet
      : post.type === 'document' || post.type === 'livestream'
      ? FileText
      : null;

  const kindLabel = getEditorialKindLabel(post.editorialKind);
  const showDistinctKind =
    Boolean(kindLabel) && !areEditorialLabelsEqual(kindLabel, post.categoryName);
  const showDistinctFormat =
    Boolean(formatLabel) &&
    !areEditorialLabelsEqual(formatLabel, post.categoryName) &&
    (!showDistinctKind || !areEditorialLabelsEqual(formatLabel, kindLabel));

  if (variant === 'compact') {
    return (
      <article className="group py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5">
        {indexLabel && (
          <span className="font-display text-[1.75rem] font-extrabold text-[var(--editorial-primary)] font-tabular leading-none pt-0.5 shrink-0 w-7 transition-transform duration-200 group-hover:translate-x-0.5">
            {indexLabel}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
            <span>{post.categoryName}</span>
            {showDistinctKind && (
              <>
                <span aria-hidden="true" className="text-[var(--editorial-muted)]/55">
                  ·
                </span>
                <span className="text-[var(--editorial-muted)]">{kindLabel}</span>
              </>
            )}
            {showDistinctFormat && (
              <>
                <span aria-hidden="true" className="text-[var(--editorial-muted)]/55">
                  ·
                </span>
                <span>{formatLabel}</span>
              </>
            )}
            {post.pinnedInFeed && (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <Pin className="w-3 h-3" aria-hidden="true" />
                <span>Fijada</span>
              </span>
            )}
          </div>
          <h3 className="mt-1 font-display text-[18px] sm:text-[19px] font-bold leading-[1.12] headline-balance line-clamp-2 text-[var(--editorial-ink)]">
            <a
              href={`/articulo/${post.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleOpen();
              }}
              className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
            >
              {post.title}
            </a>
          </h3>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--editorial-muted)]">
            <span className="font-semibold text-[var(--editorial-ink)] inline-flex items-center gap-1 truncate max-w-[65%]">
              <span className="truncate">{post.authorName}</span>
              {verified && <VerifiedBadge size="xs" />}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular shrink-0">{post.readTimeMinutes} min</span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'horizontal') {
    return (
      <article
        className={`group h-full rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden grid grid-cols-12 hover:border-[var(--editorial-border-strong)] hover:-translate-y-0.5 transition-all duration-200 ${
          showHoverEffects ? 'theme-card-hover-glow' : ''
        }`}
      >
        <a
          href={`/articulo/${post.slug}`}
          onClick={(e) => {
            e.preventDefault();
            handleOpen();
          }}
          className="col-span-5 aspect-[4/3] sm:aspect-auto sm:min-h-[140px] bg-neutral-900 overflow-hidden relative block"
        >
          <EditorialImage
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            fallbackTitle={post.title}
            fallbackCategory={post.categoryName}
            width={480}
            height={360}
            sensitive={post.sensitiveContent}
            sensitiveWarning={post.sensitiveWarning}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
        </a>
        <div className="col-span-7 p-4 flex flex-col justify-between gap-2.5 border-l border-[var(--editorial-border)]">
          <div>
            <p className="text-[10px] font-display font-bold uppercase tracking-[0.15em] text-[var(--editorial-primary)]">
              {post.galleryItems?.length
                ? `${post.galleryItems.length} fotografías`
                : formatLabel || post.categoryName}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold leading-[1.12] headline-balance line-clamp-2 text-[var(--editorial-ink)]">
              <a
                href={`/articulo/${post.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleOpen();
                }}
                className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
              >
                {post.title}
              </a>
            </h3>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--editorial-muted)] pt-2 border-t border-[var(--editorial-border)]">
            <span className="truncate font-medium text-[var(--editorial-ink)]">{post.authorName}</span>
            <span className="font-tabular shrink-0">{post.readTimeMinutes} min</span>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'opinion') {
    return (
      <article
        className={`group relative h-full rounded-xl editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 flex flex-col justify-between hover:border-[var(--editorial-border-strong)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden ${
          showHoverEffects ? 'theme-card-hover-glow' : ''
        }`}
      >
        <Quote
          className="absolute top-4 right-4 w-8 h-8 text-[var(--editorial-primary)]/12 group-hover:text-[var(--editorial-primary)]/22 transition-colors pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-center gap-3 pb-4 border-b border-[var(--editorial-border)]">
            <div className="w-11 h-11 rounded-full shrink-0 overflow-hidden bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border-strong)]">
              <EditorialImage
                src={post.authorAvatar || post.coverImage}
                alt={`Retrato de ${post.authorName}`}
                fallbackTitle={post.authorName}
                fallbackCategory="Columna"
                width={96}
                height={96}
                allowInDataSaver
              />
            </div>
            <div className="min-w-0 pr-6">
              <a
                href={`/colaborador/${authorTargetId}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/colaborador/${authorTargetId}`);
                }}
                className="font-display text-base font-bold uppercase tracking-wide text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] inline-flex items-center gap-1.5 max-w-full"
              >
                <span className="truncate">{post.authorName}</span>
                {verified && <VerifiedBadge size="xs" />}
              </a>
              <p className="text-[11px] font-display uppercase tracking-wider text-[var(--editorial-muted)] truncate">
                {post.authorOutletType === 'medio' ? 'Medio colaborador' : 'Columnista'} · {kindLabel}
              </p>
            </div>
          </div>
          <h3 className="mt-4 font-display text-2xl font-bold leading-[1.08] headline-balance line-clamp-3 text-[var(--editorial-ink)]">
            <a
              href={`/articulo/${post.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleOpen();
              }}
              className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
            >
              {post.title}
            </a>
          </h3>
          {post.subtitle && (
            <p className="mt-2.5 text-sm text-[var(--editorial-muted)] line-clamp-3 leading-relaxed font-editorial">
              {post.subtitle}
            </p>
          )}
        </div>
        <div className="mt-5 pt-3 border-t border-[var(--editorial-border)] flex items-center justify-between text-xs text-[var(--editorial-muted)]">
          <span>
            {formatDateEs(post.publishedAt || post.createdAt)} ·{' '}
            <span className="font-tabular">{post.readTimeMinutes} min</span>
          </span>
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isSaved ? 'Quitar de guardados' : 'Guardar artículo'}
            className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-sm cursor-pointer transition-colors -mr-1.5 ${
              isSaved
                ? 'text-[var(--editorial-primary)]'
                : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </article>
    );
  }

  const isLead = variant === 'featured_lead';
  const isVideo = variant === 'video';
  const aspectClass = isLead || isVideo ? 'aspect-[16/9]' : 'aspect-[16/10]';

  return (
    <article
      className={`group h-full flex flex-col rounded-xl overflow-hidden border border-[var(--editorial-border)] bg-[var(--editorial-surface)] hover:border-[var(--editorial-border-strong)] hover:-translate-y-0.5 transition-all duration-200 ${
        showHoverEffects ? 'theme-card-hover-glow' : ''
      }`}
    >
      <a
        href={`/articulo/${post.slug}`}
        onClick={(e) => {
          e.preventDefault();
          handleOpen();
        }}
        className={`relative ${aspectClass} overflow-hidden bg-neutral-900 block shrink-0 border-b border-[var(--editorial-border)]`}
      >
        <EditorialImage
          src={post.coverImage}
          alt={post.coverAlt || post.title}
          fallbackTitle={post.title}
          fallbackCategory={post.categoryName}
          width={isLead ? 1000 : 800}
          height={isLead ? 562 : 500}
          sensitive={post.sensitiveContent}
          sensitiveWarning={post.sensitiveWarning}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />
        {isVideo && (
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors flex items-center justify-center pointer-events-none">
            <span className="w-12 h-12 rounded-sm bg-[var(--editorial-primary)]/95 text-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform duration-200">
              <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
            </span>
          </div>
        )}
        {FormatIcon && (
          <div className="absolute bottom-3 left-3 z-10 rounded-xs bg-[#111112]/92 text-white px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
            <FormatIcon className="w-3 h-3 text-[#FCA5A5]" aria-hidden="true" />
            <span>{formatLabel}</span>
            {post.mediaDurationLabel && (
              <span className="font-tabular text-neutral-300 border-l border-white/25 pl-1.5">
                {post.mediaDurationLabel}
              </span>
            )}
          </div>
        )}
        {post.pinnedInFeed && (
          <div className="absolute top-3 left-3 z-10 rounded-xs bg-[#111112]/92 text-amber-300 px-2 py-1 flex items-center gap-1 text-[10px] font-display font-bold uppercase tracking-[0.14em]">
            <Pin className="w-3 h-3" aria-hidden="true" />
            <span>Fijada</span>
          </div>
        )}
        {(isLead || post.pinnedInFeed) && <ThemeCardRibbon />}
      </a>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold uppercase tracking-[0.15em]">
            <div className="flex items-center gap-1.5 text-[var(--editorial-primary)] min-w-0">
              <a
                href={`/categoria/${post.categorySlug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/categoria/${post.categorySlug}`);
                }}
                className="hover:underline truncate"
              >
                {post.categoryName}
              </a>
              {showDistinctKind && (
                <>
                  <span aria-hidden="true" className="text-[var(--editorial-muted)]/55">
                    ·
                  </span>
                  <span className="text-[var(--editorial-muted)] shrink-0">{kindLabel}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handleBookmark}
              aria-label={isSaved ? 'Quitar de guardados' : 'Guardar artículo'}
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-sm cursor-pointer shrink-0 transition-colors -mr-1.5 ${
                isSaved
                  ? 'text-[var(--editorial-primary)]'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <h3
            className={`mt-2 font-display font-bold leading-[1.08] headline-balance line-clamp-3 text-[var(--editorial-ink)] ${
              isLead ? 'text-2xl sm:text-[1.9rem]' : 'text-xl sm:text-[1.35rem]'
            }`}
          >
            <a
              href={`/articulo/${post.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleOpen();
              }}
              className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
            >
              {post.title}
            </a>
          </h3>

          {post.subtitle && (
            <p className="mt-2.5 text-sm text-[var(--editorial-muted)] line-clamp-3 leading-relaxed font-editorial">
              {post.subtitle}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[var(--editorial-border)] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--editorial-muted)]">
          <a
            href={`/colaborador/${authorTargetId}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/colaborador/${authorTargetId}`);
            }}
            className="font-semibold text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] transition-colors inline-flex items-center gap-1"
          >
            <span>{post.authorName}</span>
            {verified && <VerifiedBadge size="xs" />}
          </a>
          <span aria-hidden="true">·</span>
          <span>{formatDateEs(post.publishedAt || post.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-tabular">{post.readTimeMinutes} min</span>
        </div>
      </div>
    </article>
  );
};
