import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Quote, Share2 } from 'lucide-react';
import { Post } from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';

interface ArticleShareBarProps {
  post: Post;
  siteName: string;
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
  shareLinks,
  copied,
  onCopyLink,
  onQuoteShare,
  onOpenReport,
  onNavigate,
}) => {
  const [showSharePreview, setShowSharePreview] = useState(false);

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

      <div className="mt-6 py-4 border-y border-[var(--editorial-border)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1 text-[var(--editorial-muted)] mr-1">
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Compartir:
          </span>
          <a
            href={shareLinks.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            WhatsApp
          </a>
          <a
            href={shareLinks.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            X
          </a>
          <a
            href={shareLinks.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            Facebook
          </a>
          <a
            href={shareLinks.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] transition-colors"
          >
            Telegram
          </a>
          <button
            type="button"
            onClick={onCopyLink}
            className="px-3 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar enlace'}</span>
          </button>
          <button
            type="button"
            onClick={onQuoteShare}
            className="px-3 py-1 rounded-full border border-[var(--editorial-primary)]/40 text-[var(--editorial-primary)] hover:bg-[var(--editorial-primary)] hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Quote className="w-3.5 h-3.5" />
            <span>Tarjeta de cita</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSharePreview((v) => !v)}
            className="px-2.5 py-1 text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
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

      {showSharePreview && (
        <div className="mt-4 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] grid grid-cols-1 sm:grid-cols-12 overflow-hidden">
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
