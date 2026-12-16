import React from 'react';
import { resolveBrandLogoUrl } from '../../lib/utils';
import { WeeklyEditionTheme } from '../../types/editorial';

interface TypographicCoverProps {
  /** Titular principal de la edición o del artículo sin fotografía */
  headline: string;
  /** Número de edición (ej. 1 -> "N.º 001") para Portada de la semana */
  editionNumber?: number;
  /** Etiqueta superior (categoría o kicker editorial) */
  kicker?: string;
  /** Fecha o línea de vigencia */
  dateLabel?: string;
  /** Bajada o subtítulo opcional */
  subheadline?: string;
  /** Nombre del medio */
  siteName?: string;
  /** URL del logo oficial */
  logoUrl?: string;
  /** Paleta editorial de la portada */
  themeStyle?: WeeklyEditionTheme;
  /** Modo edición monumental o cubierta automática para artículo sin foto */
  variant?: 'edition' | 'article';
  /** Tamaño compacto cuando se renderiza dentro de tarjetas pequeñas */
  compact?: boolean;
  className?: string;
}

const COVER_THEME_STYLES: Record<
  WeeklyEditionTheme,
  {
    root: string;
    border: string;
    kicker: string;
    meta: string;
    headline: string;
    subheadline: string;
    rule: string;
    numberTint: string;
    footerBg: string;
  }
> = {
  ink: {
    root: 'bg-gradient-to-br from-[#0E0F12] via-[#141519] to-[#1D1214] text-[#F7F4EC]',
    border: 'border-white/15',
    kicker: 'text-[#FACC15]',
    meta: 'text-neutral-300/85',
    headline: 'text-[#FAF7F0]',
    subheadline: 'text-neutral-300',
    rule: 'border-white/15',
    numberTint: 'text-white/[0.06]',
    footerBg: 'bg-black/25',
  },
  paper: {
    root: 'bg-gradient-to-br from-[#F8F4EC] via-[#F4EEE2] to-[#ECE4D5] text-[#141414]',
    border: 'border-[#141414]/15',
    kicker: 'text-[#B91C1C]',
    meta: 'text-[#57534E]',
    headline: 'text-[#111111]',
    subheadline: 'text-[#44403C]',
    rule: 'border-[#141414]/18',
    numberTint: 'text-[#141414]/[0.05]',
    footerBg: 'bg-[#141414]/[0.035]',
  },
  crimson: {
    root: 'bg-gradient-to-br from-[#991B1B] via-[#7F1313] to-[#4A0A0A] text-[#FFFDF8]',
    border: 'border-white/20',
    kicker: 'text-[#FDE047]',
    meta: 'text-rose-100/85',
    headline: 'text-white',
    subheadline: 'text-rose-100/90',
    rule: 'border-white/20',
    numberTint: 'text-white/[0.08]',
    footerBg: 'bg-black/25',
  },
};

export const TypographicCover: React.FC<TypographicCoverProps> = ({
  headline,
  editionNumber,
  kicker,
  dateLabel,
  subheadline,
  siteName = 'Revista Digital Alternativa',
  logoUrl,
  themeStyle = 'ink',
  variant = 'edition',
  compact = false,
  className = '',
}) => {
  const palette = COVER_THEME_STYLES[themeStyle] || COVER_THEME_STYLES.ink;
  const formattedNumber =
    typeof editionNumber === 'number' && editionNumber > 0
      ? `N.º ${String(editionNumber).padStart(3, '0')}`
      : '';
  const watermarkText =
    typeof editionNumber === 'number' && editionNumber > 0
      ? String(editionNumber).padStart(2, '0')
      : (kicker || headline || 'R').trim().slice(0, 1).toUpperCase();

  const resolvedLogo = resolveBrandLogoUrl(logoUrl);
  const titleLen = headline.trim().length;

  const headlineSizeClass =
    variant === 'edition'
      ? compact
        ? titleLen > 75
          ? 'text-xl sm:text-2xl'
          : 'text-2xl sm:text-[1.7rem]'
        : titleLen > 90
        ? 'text-3xl sm:text-4xl lg:text-5xl'
        : titleLen > 50
        ? 'text-4xl sm:text-5xl lg:text-[3.6rem]'
        : 'text-4xl sm:text-6xl lg:text-[4.25rem]'
      : compact
      ? titleLen > 70
        ? 'text-sm sm:text-base'
        : 'text-base sm:text-lg'
      : titleLen > 85
      ? 'text-lg sm:text-xl'
      : 'text-xl sm:text-2xl';

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between select-none ${palette.root} ${className}`}
    >
      {/* Franja tricolor superior (negro · oro · rojo) inspirada en el logo oficial */}
      <div aria-hidden="true" className="w-full shrink-0 flex flex-col">
        <span className="block h-[3px] bg-[#0D0D0F]" />
        <span className="block h-[2px] bg-[#EAB308]" />
        <span className="block h-[3px] bg-[#B91C1C]" />
      </div>

      {/* Trama geométrica tolimense sutil */}
      <div aria-hidden="true" className="absolute inset-0 opacity-20 tolima-weave-bg pointer-events-none" />

      {/* Numeral o letra monumental de fondo */}
      <div
        aria-hidden="true"
        className={`absolute -right-3 -bottom-6 font-display font-extrabold leading-none pointer-events-none ${palette.numberTint} ${
          variant === 'edition' && !compact ? 'text-[10rem] sm:text-[14rem]' : 'text-[6.5rem] sm:text-[8rem]'
        }`}
      >
        {watermarkText}
      </div>

      {/* Contenido tipográfico principal */}
      <div
        className={`relative z-10 flex-1 flex flex-col justify-between ${
          variant === 'edition' && !compact
            ? 'p-6 sm:p-9 lg:p-11 gap-6'
            : compact
            ? 'p-3.5 sm:p-4 gap-2.5'
            : 'p-5 sm:p-6 gap-4'
        }`}
      >
        {/* Folio superior */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${palette.rule}`}
        >
          <span
            className={`font-display font-extrabold uppercase tracking-[0.16em] ${palette.kicker} ${
              compact ? 'text-[9.5px]' : 'text-[11px] sm:text-xs'
            }`}
          >
            {kicker || (variant === 'edition' ? 'Portada de la semana' : 'Edición impresa digital')}
          </span>
          <span
            className={`font-tabular font-semibold uppercase tracking-[0.1em] ${palette.meta} ${
              compact ? 'text-[9.5px]' : 'text-[11px]'
            }`}
          >
            {[formattedNumber, dateLabel].filter(Boolean).join(' · ') || 'Flandes, Tolima'}
          </span>
        </div>

        {/* Titular principal */}
        <div className="my-auto space-y-2.5">
          <h3
            className={`font-display font-extrabold uppercase tracking-tight leading-[0.98] headline-balance ${palette.headline} ${headlineSizeClass} ${
              variant === 'article' ? 'line-clamp-4' : ''
            }`}
          >
            {headline}
          </h3>
          {subheadline && variant === 'edition' && !compact && (
            <p
              className={`font-editorial text-sm sm:text-lg leading-relaxed max-w-2xl line-clamp-3 ${palette.subheadline}`}
            >
              {subheadline}
            </p>
          )}
        </div>

        {/* Pie editorial con logo oficial */}
        <div
          className={`pt-2.5 border-t ${palette.rule} flex items-center justify-between gap-2.5`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={resolvedLogo}
              alt={siteName}
              width={compact ? 22 : 30}
              height={compact ? 22 : 30}
              referrerPolicy="no-referrer"
              className={`${
                compact ? 'w-5 h-5' : 'w-7 h-7'
              } rounded-xs object-cover bg-white border ${palette.border} shrink-0`}
            />
            <span
              className={`font-display font-extrabold uppercase tracking-[0.12em] truncate ${palette.headline} ${
                compact ? 'text-[9.5px]' : 'text-[11px] sm:text-xs'
              }`}
            >
              {siteName}
            </span>
          </div>
          <span
            className={`font-tabular uppercase tracking-[0.1em] shrink-0 ${palette.meta} ${
              compact ? 'text-[9px]' : 'text-[10.5px]'
            }`}
          >
            Flandes, Tolima
          </span>
        </div>
      </div>
    </div>
  );
};
