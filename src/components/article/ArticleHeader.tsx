import React, { useState } from 'react';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  MapPin,
  Maximize2,
  Pause,
  Play,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import { FontSizeScale, PaperTheme, useSite } from '../../context/SiteContext';
import { areEditorialLabelsEqual, formatDateEs, getEditorialKindLabel } from '../../lib/utils';
import { FactCheckStatus, Post } from '../../types/editorial';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialImage } from '../EditorialImage';
import {
  EDITORIAL_EASE,
  EditorialAudioVisualizer,
  useEditorialMotionDisabled,
} from '../ui/EditorialMotion';
import { EditorialButton } from '../ui/EditorialPrimitives';
import { TypographicCover } from '../editorial/TypographicCover';
import { VerifiedBadge } from '../VerifiedBadge';

interface ArticleHeaderProps {
  post: Post;
  resolvedAuthorName: string;
  resolvedAuthorAvatar?: string;
  authorTargetId: string;
  verified: boolean;
  wasSignificantlyUpdated: boolean;
  fontSize: FontSizeScale;
  setFontSize: (s: FontSizeScale) => void;
  readingMode: boolean;
  setReadingMode: (v: boolean) => void;
  isSaved: boolean;
  onBookmarkClick: () => void;
  speechStatus: 'idle' | 'playing' | 'paused';
  speechRate: number;
  setSpeechRate: (r: number) => void;
  onToggleSpeech: () => void;
  onStopSpeech: () => void;
  onNavigate: (path: string) => void;
  onOpenInfographic: () => void;
}

const FACT_CHECK_LABELS: Record<FactCheckStatus, string> = {
  verified: 'Verificado con fuentes',
  contrasted: 'Información contrastada',
  opinion: 'Columna de opinión',
  developing: 'Noticia en desarrollo',
};

export const ArticleHeader: React.FC<ArticleHeaderProps> = ({
  post,
  resolvedAuthorName,
  resolvedAuthorAvatar,
  authorTargetId,
  verified,
  wasSignificantlyUpdated,
  fontSize,
  setFontSize,
  readingMode,
  setReadingMode,
  isSaved,
  onBookmarkClick,
  speechStatus,
  speechRate,
  setSpeechRate,
  onToggleSpeech,
  onStopSpeech,
  onNavigate,
  onOpenInfographic,
}) => {
  const [summaryOpen, setSummaryOpen] = useState(true);
  const { paperTheme, setPaperTheme, siteConfig } = useSite();
  const motionDisabled = useEditorialMotionDisabled();

  const coverLayout = post.coverLayout || 'full';
  const headerStyle = post.headerStyle || 'classic';
  const kindLabel = getEditorialKindLabel(post.editorialKind);
  const showDistinctKind =
    Boolean(kindLabel) && !areEditorialLabelsEqual(kindLabel, post.categoryName);
  const showDistinctSeries =
    Boolean(post.seriesTitle) &&
    !areEditorialLabelsEqual(post.seriesTitle, post.categoryName) &&
    (!showDistinctKind || !areEditorialLabelsEqual(post.seriesTitle, kindLabel));
  const factLabel = post.factCheckStatus ? FACT_CHECK_LABELS[post.factCheckStatus] : '';

  return (
    <>
      {/* Encabezado y variantes de portada */}
      {coverLayout === 'overlay' && post.coverImage && post.type !== 'video' ? (
        <header className="relative max-w-4xl mx-auto rounded-md overflow-hidden bg-[#111111] text-white min-h-[420px] flex items-end p-6 sm:p-10 shadow-xl border border-[var(--editorial-border-strong)]">
          <EditorialImage
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            fallbackTitle={post.title}
            fallbackCategory={post.categoryName}
            priority
            sensitive={post.sensitiveContent}
            sensitiveWarning={post.sensitiveWarning}
            wrapperClassName="absolute inset-0"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/65 to-black/25 pointer-events-none" />
          <div className="relative z-10 max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.14em]">
              <a
                href={`/categoria/${post.categorySlug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/categoria/${post.categorySlug}`);
                }}
                className="text-[#FCA5A5] underline decoration-[#FCA5A5]/60 underline-offset-4 hover:text-white transition-colors"
              >
                {post.categoryName}
              </a>
              {showDistinctKind && <span className="text-neutral-200">· {kindLabel}</span>}
              {showDistinctSeries && <span className="text-neutral-300">· {post.seriesTitle}</span>}
              {post.regionTag && (
                <span className="inline-flex items-center gap-1 text-neutral-300">
                  · <MapPin className="w-3 h-3" aria-hidden="true" /> {post.regionTag}
                </span>
              )}
              {factLabel && (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  · <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> {factLabel}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.03] tracking-tight headline-balance">
              {post.title}
            </h1>
            {post.subtitle && (
              <p className="text-base sm:text-xl text-neutral-200 leading-relaxed font-editorial">
                {post.subtitle}
              </p>
            )}
          </div>
        </header>
      ) : (
        <header
          className={
            headerStyle === 'editorial'
              ? 'max-w-4xl mx-auto rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-9'
              : headerStyle === 'minimal'
              ? 'text-center max-w-3xl mx-auto'
              : 'max-w-4xl mx-auto'
          }
        >
          <div
            className={
              coverLayout === 'compact' && post.coverImage && post.type !== 'video'
                ? 'grid grid-cols-1 md:grid-cols-12 gap-6 items-center'
                : ''
            }
          >
            <div
              className={
                coverLayout === 'compact' && post.coverImage && post.type !== 'video' ? 'md:col-span-7' : ''
              }
            >
              <div
                className={`flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-[0.12em] text-[var(--editorial-primary)] ${
                  headerStyle === 'minimal' ? 'justify-center' : ''
                }`}
              >
                <a
                  href={`/categoria/${post.categorySlug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/categoria/${post.categorySlug}`);
                  }}
                  className="hover:underline"
                >
                  {post.categoryName}
                </a>
                {showDistinctKind && (
                  <>
                    <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                      ·
                    </span>
                    <span className="text-[var(--editorial-muted)]">{kindLabel}</span>
                  </>
                )}
                {showDistinctSeries && post.seriesTitle && (
                  <>
                    <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                      ·
                    </span>
                    <a
                      href={`/serie/${encodeURIComponent(post.seriesTitle.toLowerCase())}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/buscar');
                      }}
                      className="text-[var(--editorial-ink)] hover:underline"
                    >
                      {post.seriesTitle}
                    </a>
                  </>
                )}
                {post.regionTag && (
                  <>
                    <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--editorial-muted)]">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {post.regionTag}
                    </span>
                  </>
                )}
                {factLabel && (
                  <>
                    <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {factLabel}
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-3 font-display text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold leading-[1.03] tracking-tight headline-balance text-[var(--editorial-ink)]">
                {post.title}
              </h1>

              {post.subtitle && (
                <p className="mt-4 text-lg sm:text-xl text-[var(--editorial-muted)] leading-relaxed font-editorial">
                  {post.subtitle}
                </p>
              )}
            </div>

            {coverLayout === 'compact' && post.coverImage && post.type !== 'video' && (
              <figure className="md:col-span-5">
                <div className="aspect-[4/3] rounded-md overflow-hidden bg-neutral-900 border border-[var(--editorial-border)]">
                  <EditorialImage
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    fallbackTitle={post.title}
                    fallbackCategory={post.categoryName}
                    priority
                    sensitive={post.sensitiveContent}
                    sensitiveWarning={post.sensitiveWarning}
                    className="w-full h-full object-cover"
                  />
                </div>
                {(post.coverAlt || post.coverCredit) && (
                  <figcaption className="mt-1.5 text-[11px] text-[var(--editorial-muted)] italic">
                    {post.coverAlt || post.coverCredit}
                  </figcaption>
                )}
              </figure>
            )}
          </div>
        </header>
      )}

      {/* Resumen en 30 segundos */}
      {post.summary30s && post.summary30s.trim() && (
        <div className="max-w-4xl mx-auto mt-6 rounded-md editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] px-5 py-4 editorial-broadsheet-grain">
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <span className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
              Resumen en 30 segundos
            </span>
            {summaryOpen ? (
              <ChevronUp className="w-4 h-4 text-[var(--editorial-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--editorial-muted)] shrink-0" />
            )}
          </button>
          <AnimatePresence initial={false}>
            {summaryOpen && (
              <motion.p
                initial={motionDisabled ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={motionDisabled ? undefined : { opacity: 0, height: 0 }}
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                className="mt-2.5 text-sm sm:text-base font-editorial leading-relaxed text-[var(--editorial-ink)]/90 overflow-hidden"
              >
                {post.summary30s}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Firma y barra de herramientas de lectura */}
      <div className="max-w-4xl mx-auto mt-6 py-4 border-y border-[var(--editorial-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--editorial-surface-subtle)] shrink-0 ring-2 ring-[var(--editorial-primary)]/20 flex items-center justify-center">
            {resolvedAuthorAvatar ? (
              <EditorialImage
                src={resolvedAuthorAvatar}
                alt={resolvedAuthorName}
                fallbackTitle={resolvedAuthorName}
                allowInDataSaver
              />
            ) : (
              <span className="font-display text-base font-extrabold text-[var(--editorial-ink)]">
                {resolvedAuthorName.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <a
              href={`/colaborador/${authorTargetId}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/colaborador/${authorTargetId}`);
              }}
              className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wide hover:text-[var(--editorial-primary)] text-[var(--editorial-ink)] transition-colors"
            >
              <span>{resolvedAuthorName}</span>
              {verified && <VerifiedBadge size="xs" />}
            </a>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--editorial-muted)]">
              <span>Publicado: {formatDateEs(post.publishedAt || post.createdAt, true)}</span>
              {wasSignificantlyUpdated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--editorial-ink)] font-medium">
                    Actualizado: {formatDateEs(post.updatedAt, true)}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-tabular">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {post.readTimeMinutes} min
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-tabular">
                <Eye className="w-3 h-3" aria-hidden="true" />
                {(post.viewCount || 0).toLocaleString('es-CO')} lecturas
              </span>
            </div>
          </div>
        </div>

        <div className="print-hidden flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Superficie de papel"
            className="inline-flex items-center rounded-sm overflow-hidden border border-[var(--editorial-border)] bg-[var(--editorial-surface)]"
          >
            {(
              [
                { id: 'paper', label: 'Papel' },
                { id: 'sepia', label: 'Sepia' },
                { id: 'dark', label: 'Noche' },
              ] as Array<{ id: PaperTheme; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaperTheme(opt.id)}
                className={`px-2.5 min-h-[36px] text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  paperTheme === opt.id
                    ? 'bg-[var(--editorial-primary)] text-white'
                    : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-sm overflow-hidden border border-[var(--editorial-border)] bg-[var(--editorial-surface)]">
            {(['sm', 'md', 'lg', 'xl'] as FontSizeScale[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => setFontSize(s)}
                aria-label={`Tamaño de letra ${s}`}
                className={`px-2.5 min-h-[36px] text-xs font-display font-bold cursor-pointer transition-colors ${
                  fontSize === s
                    ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                    : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                }`}
              >
                {['A-', 'A', 'A+', 'A++'][idx]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setReadingMode(!readingMode)}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-sm border text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              readingMode
                ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)]'
                : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] hover:border-[var(--editorial-primary)]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Enfoque</span>
          </button>

          <button
            type="button"
            onClick={onBookmarkClick}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-sm border text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              isSaved
                ? 'border-[var(--editorial-primary)] text-[var(--editorial-primary)] bg-[var(--editorial-primary)]/10'
                : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] hover:border-[var(--editorial-primary)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
            <span>{isSaved ? 'Guardado' : 'Guardar'}</span>
          </button>
        </div>
      </div>

      {/* Barra de lectura en voz alta */}
      <div className="print-hidden max-w-4xl mx-auto mt-4 rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {speechStatus === 'playing' ? (
            <EditorialAudioVisualizer playing bars={4} className="h-4 text-[var(--editorial-primary)]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" aria-hidden="true" />
          )}
          <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
            Versión en audio (lectura en voz alta)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Velocidad de lectura en voz alta"
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="px-2.5 min-h-[36px] rounded-sm text-xs font-tabular border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-[var(--editorial-ink)] focus:outline-none focus:border-[var(--editorial-primary)]"
          >
            <option value={0.85}>0.85x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>
          <EditorialButton variant="ink" size="sm" onClick={onToggleSpeech}>
            {speechStatus === 'playing' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{speechStatus === 'playing' ? 'Pausar' : speechStatus === 'paused' ? 'Reanudar' : 'Escuchar'}</span>
          </EditorialButton>
          {speechStatus !== 'idle' && (
            <button
              type="button"
              onClick={onStopSpeech}
              aria-label="Detener audio"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-sm border border-[var(--editorial-border)] text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer transition-colors"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Portada completa, infografía ampliable o portada tipográfica automática si no hay foto */}
      {coverLayout === 'full' && post.coverImage && post.type !== 'video' ? (
        <figure className="max-w-4xl mx-auto mt-8">
          <div
            className={`relative rounded-md overflow-hidden bg-neutral-900 border border-[var(--editorial-border)] ${
              post.type === 'infographic' ? 'cursor-zoom-in' : 'aspect-[16/9]'
            }`}
            onClick={() => {
              if (post.type === 'infographic') onOpenInfographic();
            }}
          >
            <EditorialImage
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              fallbackTitle={post.title}
              fallbackCategory={post.categoryName}
              priority
              sensitive={post.sensitiveContent}
              sensitiveWarning={post.sensitiveWarning}
              className={post.type === 'infographic' ? 'w-full h-auto object-contain' : 'w-full h-full object-cover'}
            />
            {post.type === 'infographic' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenInfographic();
                }}
                className="print-hidden absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-black/82 text-white font-display text-xs font-bold uppercase tracking-wider shadow cursor-pointer hover:bg-black"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Ampliar infografía</span>
              </button>
            )}
          </div>
          {(post.coverAlt || post.coverCredit) && (
            <figcaption className="mt-2.5 text-xs text-[var(--editorial-muted)] italic flex flex-wrap justify-between gap-2">
              <span>{post.coverAlt}</span>
              {post.coverCredit && <span className="not-italic font-display uppercase tracking-wider">{post.coverCredit}</span>}
            </figcaption>
          )}
        </figure>
      ) : !post.coverImage?.trim() && post.type !== 'video' ? (
        <div className="max-w-4xl mx-auto mt-8 rounded-md overflow-hidden border border-[var(--editorial-border-strong)] shadow-sm">
          <TypographicCover
            variant="article"
            headline={post.title}
            kicker={post.categoryName}
            dateLabel={formatDateEs(post.publishedAt || post.createdAt)}
            siteName={siteConfig.siteName}
            logoUrl={siteConfig.logoUrl}
            themeStyle="ink"
            className="min-h-[240px] sm:min-h-[290px]"
          />
        </div>
      ) : null}
    </>
  );
};
