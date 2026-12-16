import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookMarked, Check, Copy, Quote, Share2 } from 'lucide-react';
import { formatDateEs, toDate } from '../../lib/utils';
import { Post } from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';

type CitationFormat = 'journalistic' | 'apa' | 'mla';

interface ArticleShareBarProps {
  post: Post;
  siteName: string;
  authorName?: string;
  articleUrl?: string;
  shareLinks: {
    whatsapp: string;
    twitter: string;
    facebook: string;
    telegram: string;
  };
  copied: boolean;
  onCopyLink: () => void;
  onQuoteShare: () => void;
  onOpenReport: () => void;
  onNavigate: (path: string) => void;
}

export const ArticleShareBar: React.FC<ArticleShareBarProps> = ({
  post,
  siteName,
  authorName,
  articleUrl,
  shareLinks,
  copied,
  onCopyLink,
  onQuoteShare,
  onOpenReport,
  onNavigate,
}) => {
  const [showSharePreview, setShowSharePreview] = useState(false);
  const [showCitationBox, setShowCitationBox] = useState(false);
  const [citationFormat, setCitationFormat] = useState<CitationFormat>('journalistic');
  const [copiedCitation, setCopiedCitation] = useState(false);

  const resolvedAuthor = authorName || post.authorName;
  const canonicalUrl =
    articleUrl || (typeof window !== 'undefined' ? window.location.href : '');

  const citationText = useMemo(() => {
    const d = toDate(post.publishedAt || post.createdAt);
    const year = d.getFullYear();
    const formattedDate = formatDateEs(post.publishedAt || post.createdAt);
    if (citationFormat === 'apa') {
      return `${resolvedAuthor}. (${year}, ${formattedDate}). ${post.title}. ${siteName}. ${canonicalUrl}`;
    }
    if (citationFormat === 'mla') {
      return `${resolvedAuthor}. «${post.title}». ${siteName}, ${formattedDate}, ${canonicalUrl}.`;
    }
    return `«${post.title}», por ${resolvedAuthor}, publicado en ${siteName} el ${formattedDate}. Disponible en: ${canonicalUrl}`;
  }, [citationFormat, post.publishedAt, post.createdAt, post.title, resolvedAuthor, siteName, canonicalUrl]);

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citationText);
      setCopiedCitation(true);
      window.setTimeout(() => setCopiedCitation(false), 2000);
    } catch {
      // Ignorar si no hay permiso de portapapeles
    }
  };

  return (
    <>
      {post.tags && post.tags.length > 0 && (
        <div className="mt-10 pt-6 border-t border-[var(--editorial-border)] flex flex-wrap items-center gap-2 text-xs font-display uppercase tracking-wider">
          <span className="font-bold text-[var(--editorial-muted)]">Etiquetas:</span>
          {post.tags.map((tag, i) => (
            <React.Fragment key={tag}>
              <a
                href={`/etiqueta/${encodeURIComponent(tag)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/etiqueta/${encodeURIComponent(tag)}`);
                }}
                className="hover:text-[var(--editorial-primary)] underline underline-offset-4 text-[var(--editorial-ink)]"
              >
                #{tag}
              </a>
              {i < post.tags.length - 1 && (
                <span aria-hidden="true" className="text-[var(--editorial-muted)]/60">
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="print-hidden mt-6 py-4 border-y border-[var(--editorial-border)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1 text-[var(--editorial-muted)] mr-1">
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Compartir:
          </span>
          <a
            href={shareLinks.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            WhatsApp
          </a>
          <a
            href={shareLinks.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            X
          </a>
          <a
            href={shareLinks.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            Facebook
          </a>
          <a
            href={shareLinks.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            Telegram
          </a>
          <button
            type="button"
            onClick={onCopyLink}
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar enlace'}</span>
          </button>
          <button
            type="button"
            onClick={onQuoteShare}
            className="px-3 py-1.5 rounded-sm border border-[var(--editorial-primary)]/45 text-[var(--editorial-primary)] hover:bg-[var(--editorial-primary)] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Quote className="w-3.5 h-3.5" />
            <span>Tarjeta de cita</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCitationBox((v) => !v)}
            className={`px-3 py-1.5 rounded-sm border inline-flex items-center gap-1 cursor-pointer transition-colors ${
              showCitationBox
                ? 'border-[var(--editorial-ink)] bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                : 'border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] text-[var(--editorial-ink)]'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Citar artículo</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSharePreview((v) => !v)}
            className="px-2.5 py-1.5 text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
          >
            Vista previa social
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenReport}
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Denunciar contenido</span>
        </button>
      </div>

      {/* Generador instantáneo de citas periodísticas y académicas */}
      {showCitationBox && (
        <section
          aria-label="Citar este artículo"
          className="print-hidden mt-4 rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.15em] text-[var(--editorial-primary)]">
              Referencia lista para citar
            </p>
            <div className="inline-flex items-center rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-0.5 gap-0.5">
              {(
                [
                  { id: 'journalistic', label: 'Periodístico' },
                  { id: 'apa', label: 'APA 7' },
                  { id: 'mla', label: 'MLA' },
                ] as Array<{ id: CitationFormat; label: string }>
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setCitationFormat(fmt.id)}
                  className={`px-2.5 py-1 rounded-xs font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    citationFormat === fmt.id
                      ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                      : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <p className="rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3 font-editorial text-sm leading-relaxed text-[var(--editorial-ink)] select-all">
            {citationText}
          </p>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--editorial-muted)]">
              Uso libre con crédito a la autoría y enlace original.
            </span>
            <button
              type="button"
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {copiedCitation ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedCitation ? 'Cita copiada' : 'Copiar cita'}</span>
            </button>
          </div>
        </section>
      )}

      {showSharePreview && (
        <div className="print-hidden mt-4 rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] grid grid-cols-1 sm:grid-cols-12 overflow-hidden">
          <div className="sm:col-span-4 aspect-[4/3]">
            <EditorialImage
              src={post.coverImage}
              alt={post.title}
              fallbackTitle={post.title}
              fallbackCategory={post.categoryName}
            />
          </div>
          <div className="sm:col-span-8 p-4 space-y-1">
            <p className="text-[11px] font-display uppercase tracking-widest text-[var(--editorial-muted)]">
              {siteName} · Tarjeta para redes sociales
            </p>
            <p className="font-display text-lg font-bold leading-snug text-[var(--editorial-ink)]">{post.title}</p>
            <p className="text-xs text-[var(--editorial-muted)] line-clamp-2">
              {post.seoDescription || post.subtitle}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
