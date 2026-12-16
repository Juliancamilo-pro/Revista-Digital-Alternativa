import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Link2,
  MessageSquareText,
  PenLine,
} from 'lucide-react';
import { sanitizeExternalUrl } from '../../lib/utils';
import { ContentBlock, OtherVersionProofType, OtherVersionVerdict } from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';

/**
 * Sello visual exclusivo de "La otra versión" (corrección de editor con lápiz rojo).
 * Regla editorial: usar ÚNICAMENTE dentro del bloque "La otra versión" cuando el veredicto
 * es "Falsa" y en la página 404. En ningún otro lugar del sitio.
 */
interface RedPencilStrikeProps {
  children: React.ReactNode;
  /** "singleline" usa un trazo SVG orgánico de lápiz rojo; "multiline" mantiene el tachado legible en cada línea envuelta. */
  variant?: 'singleline' | 'multiline';
  className?: string;
}

export const RedPencilStrike: React.FC<RedPencilStrikeProps> = ({
  children,
  variant = 'multiline',
  className = '',
}) => {
  if (variant === 'singleline') {
    return (
      <del
        className={`relative inline-block no-underline text-[var(--editorial-ink)]/90 ${className}`}
      >
        <span className="relative z-[1]">{children}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 240 18"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-x-1.5 top-1/2 -translate-y-1/2 h-[14px] w-[calc(100%+12px)] z-[2] text-[var(--editorial-primary)] dark:text-[#F87171]"
        >
          <path
            d="M2 11.2 C 52 7.4, 128 8.8, 186 7.8 C 209 7.4, 226 6.8, 238 6.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d="M7 13.4 C 74 10.6, 152 10.8, 233 8.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.48"
          />
        </svg>
      </del>
    );
  }

  return (
    <del
      className={`no-underline text-[var(--editorial-ink)]/90 decoration-[var(--editorial-primary)] dark:decoration-[#F87171] line-through decoration-[2px] [text-decoration-skip-ink:none] ${className}`}
    >
      {children}
    </del>
  );
};

interface RedPencilCorrectionCueProps {
  label?: string;
}

export const RedPencilCorrectionCue: React.FC<RedPencilCorrectionCueProps> = ({
  label = 'Corrección de edición',
}) => (
  <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-primary)] dark:text-[#FCA5A5]">
    <svg
      aria-hidden="true"
      viewBox="0 0 18 14"
      className="w-3.5 h-3 shrink-0"
      fill="none"
    >
      <path
        d="M2 11.5 L8.8 3.2 L15.8 11.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    <span>{label}</span>
  </span>
);

const VERDICT_META: Record<
  OtherVersionVerdict,
  {
    label: string;
    shortNote: string;
    containerClass: string;
    icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  false: {
    label: 'Falsa',
    shortNote: 'Desmentida con prueba',
    containerClass:
      'border-[var(--editorial-primary)]/60 bg-[var(--editorial-primary)]/8 text-[var(--editorial-primary)] dark:border-[#F87171]/60 dark:bg-[#EF4444]/14 dark:text-[#FCA5A5]',
    icon: PenLine,
  },
  unconfirmed: {
    label: 'Sin confirmar',
    shortNote: 'Sin respaldo concluyente',
    containerClass:
      'border-amber-700/45 bg-amber-500/10 text-amber-900 dark:border-amber-400/45 dark:bg-amber-400/12 dark:text-amber-300',
    icon: HelpCircle,
  },
  true: {
    label: 'Cierta',
    shortNote: 'Verificada con prueba',
    containerClass:
      'border-emerald-700/45 bg-emerald-600/10 text-emerald-900 dark:border-emerald-400/45 dark:bg-emerald-400/12 dark:text-emerald-300',
    icon: CheckCircle2,
  },
};

function formatProofHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

interface OtherVersionBlockProps {
  block: ContentBlock;
  compact?: boolean;
  onImageClick?: (src: string, alt: string, caption?: string) => void;
}

export const OtherVersionBlock: React.FC<OtherVersionBlockProps> = ({
  block,
  compact = false,
  onImageClick,
}) => {
  const verdict: OtherVersionVerdict =
    block.ovVerdict === 'false' || block.ovVerdict === 'true' || block.ovVerdict === 'unconfirmed'
      ? block.ovVerdict
      : 'unconfirmed';

  const isFalse = verdict === 'false';
  const verdictInfo = VERDICT_META[verdict];
  const VerdictIcon = verdictInfo.icon;

  const saidText = (block.ovSaid || '').trim();
  const foundText = (block.ovFound || '').trim();
  const proofType: OtherVersionProofType =
    block.ovProofType === 'image' || block.ovProofType === 'document' ? block.ovProofType : 'link';
  const rawProofUrl = (block.ovProofUrl || '').trim();
  const safeProofUrl = rawProofUrl ? sanitizeExternalUrl(rawProofUrl) : '';
  const proofLabel = (block.ovProofLabel || '').trim();
  const proofAlt = (block.ovProofAlt || '').trim() || proofLabel || 'Prueba documental de La otra versión';
  const subjectResponse = (block.ovResponse || '').trim();

  const hasProof = Boolean(safeProofUrl || proofLabel);

  return (
    <aside
      aria-label={`La otra versión: calificación ${verdictInfo.label}`}
      className={`not-prose ${compact ? 'my-4' : 'my-8'} border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] overflow-hidden`}
    >
      {/* Cabecera de sello editorial con doble filete */}
      <div className="border-t-[3px] border-t-[var(--editorial-primary)] border-b border-b-[var(--editorial-border)] px-4 sm:px-6 py-3 bg-[var(--editorial-surface-subtle)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-6 h-6 border border-[var(--editorial-primary)]/50 bg-[var(--editorial-surface)] text-[var(--editorial-primary)] dark:text-[#FCA5A5] font-display text-xs font-extrabold tracking-tight"
          >
            OV
          </span>
          <div className="flex flex-col">
            <span className="font-display text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-ink)] leading-none">
              La otra versión
            </span>
            <span className="font-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--editorial-muted)] mt-0.5">
              Contraste documental · {verdictInfo.shortNote}
            </span>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-display text-[11px] font-extrabold uppercase tracking-[0.14em] ${verdictInfo.containerClass}`}
        >
          <VerdictIcon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
          <span>{verdictInfo.label}</span>
        </span>
      </div>

      {/* Contraste lado a lado: Lo que se dijo vs. Lo que encontramos */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--editorial-border)]">
        {/* Columna 1: Lo que se dijo */}
        <div className={`${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-2.5`}>
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-muted)]">
              01 · Lo que se dijo
            </p>
            {isFalse && (
              <span className="font-tabular text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-primary)] dark:text-[#FCA5A5]">
                Tachado
              </span>
            )}
          </div>

          {saidText ? (
            <p
              className={`font-editorial ${
                compact ? 'text-sm leading-relaxed' : 'text-[16.5px] sm:text-[17.5px] leading-[1.68]'
              } text-[var(--editorial-ink)] whitespace-pre-line`}
            >
              {isFalse ? (
                <RedPencilStrike variant="multiline">“{saidText}”</RedPencilStrike>
              ) : (
                <span>“{saidText}”</span>
              )}
            </p>
          ) : (
            <p className="font-editorial text-sm italic text-[var(--editorial-muted)]">
              Sin afirmación registrada todavía.
            </p>
          )}
        </div>

        {/* Columna 2: Lo que encontramos */}
        <div
          className={`${compact ? 'p-4' : 'p-5 sm:p-6'} space-y-2.5 ${
            isFalse ? 'bg-[var(--editorial-primary)]/[0.03] dark:bg-[#EF4444]/[0.05]' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-ink)]">
              02 · Lo que encontramos
            </p>
            {isFalse && <RedPencilCorrectionCue label="Dato comprobado" />}
          </div>

          {foundText ? (
            <p
              className={`font-editorial ${
                compact ? 'text-sm leading-relaxed' : 'text-[16.5px] sm:text-[17.5px] leading-[1.68]'
              } text-[var(--editorial-ink)] whitespace-pre-line`}
            >
              {foundText}
            </p>
          ) : (
            <p className="font-editorial text-sm italic text-[var(--editorial-muted)]">
              Sin hallazgo registrado todavía.
            </p>
          )}
        </div>
      </div>

      {/* Pie del bloque: La prueba y Respuesta del señalado */}
      {(hasProof || subjectResponse) && (
        <div className="border-t border-[var(--editorial-border)] divide-y divide-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)]/60">
          {hasProof && (
            <div className={`${compact ? 'px-4 py-3.5' : 'px-5 sm:px-6 py-4'} space-y-2.5`}>
              <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-primary)] dark:text-[#FCA5A5] inline-flex items-center gap-1.5">
                {proofType === 'image' ? (
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : proofType === 'document' ? (
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>03 · La prueba</span>
              </p>

              {proofType === 'image' && safeProofUrl ? (
                <figure className="space-y-2">
                  <button
                    type="button"
                    disabled={!onImageClick}
                    onClick={() => onImageClick?.(safeProofUrl, proofAlt, proofLabel || undefined)}
                    className={`block w-full overflow-hidden border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-left ${
                      onImageClick ? 'cursor-zoom-in group' : 'cursor-default'
                    }`}
                  >
                    <EditorialImage
                      src={safeProofUrl}
                      alt={proofAlt}
                      className={`w-full ${compact ? 'max-h-48' : 'max-h-[420px]'} object-contain bg-neutral-950/5 dark:bg-black/40`}
                    />
                  </button>
                  {proofLabel && (
                    <figcaption className="font-editorial text-xs sm:text-sm text-[var(--editorial-muted)] leading-snug">
                      {proofLabel}
                    </figcaption>
                  )}
                </figure>
              ) : safeProofUrl ? (
                <a
                  href={safeProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-wrap items-center justify-between gap-3 p-3 border border-[var(--editorial-border)] bg-[var(--editorial-surface)] hover:border-[var(--editorial-primary)] transition-colors group"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-sm font-bold text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors break-words">
                      {proofLabel ||
                        (proofType === 'document'
                          ? 'Consultar documento de respaldo'
                          : 'Consultar enlace de respaldo')}
                    </p>
                    <p className="font-tabular text-[11px] text-[var(--editorial-muted)] truncate">
                      {proofType === 'document' ? 'Documento adjunto' : formatProofHost(safeProofUrl) || 'Fuente externa'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-display text-[11px] font-extrabold uppercase tracking-wider text-[var(--editorial-primary)] shrink-0">
                    <span>{proofType === 'document' ? 'Abrir documento' : 'Ver fuente'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>
              ) : (
                <p className="font-editorial text-sm text-[var(--editorial-ink)]">{proofLabel}</p>
              )}
            </div>
          )}

          {subjectResponse && (
            <div className={`${compact ? 'px-4 py-3.5' : 'px-5 sm:px-6 py-4'} space-y-1.5`}>
              <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-muted)] inline-flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>04 · Respuesta del señalado</span>
              </p>
              <p className="font-editorial text-sm sm:text-[15.5px] text-[var(--editorial-ink)] leading-relaxed whitespace-pre-line">
                {subjectResponse}
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
