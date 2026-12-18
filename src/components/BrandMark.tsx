import React from 'react';

export interface BrandMarkProps {
  size?: number;
  variant?: 'color' | 'mono-light' | 'mono-dark';
  rounded?: 'none' | 'sm' | 'md';
  className?: string;
  title?: string;
}

/**
 * Monograma vectorial oficial de Revista Digital Alternativa.
 * Respeta la arquitectura del logo original (bloque negro, rojo carmesí,
 * acento dorado superior del Tolima y la «R» geométrica en negativo),
 * pero sin márgenes blancos innecesarios para verse nítido en cualquier tamaño.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 36,
  variant = 'color',
  rounded = 'sm',
  className = '',
  title = 'Revista Digital Alternativa',
}) => {
  const radiusClass =
    rounded === 'none' ? '' : rounded === 'md' ? 'rounded-[7px]' : 'rounded-[4px]';

  const leftFill =
    variant === 'mono-light'
      ? '#FFFFFF'
      : variant === 'mono-dark'
      ? '#111112'
      : '#111113';

  const rightFill =
    variant === 'mono-light'
      ? 'rgba(255,255,255,0.72)'
      : variant === 'mono-dark'
      ? '#2C2C30'
      : '#C81E1E';

  const topAccentFill =
    variant === 'mono-light'
      ? '#FFFFFF'
      : variant === 'mono-dark'
      ? '#52525B'
      : '#EAB308';

  const glyphFill =
    variant === 'mono-light' ? '#111112' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={`shrink-0 block ${radiusClass} overflow-hidden ${className}`}
    >
      {/* Mitad izquierda: tinta negra */}
      <rect x="0" y="0" width="33" height="64" fill={leftFill} />
      {/* Cuadrante superior derecho: acento dorado (Tolima / tricolor) */}
      <rect x="33" y="0" width="31" height="14" fill={topAccentFill} />
      {/* Mitad derecha principal: rojo carmesí editorial */}
      <rect x="33" y="14" width="31" height="50" fill={rightFill} />
      {/* Letra R arquitectónica de alto contraste */}
      <path
        d="M14.5 11.5H34.5C44.2 11.5 50 16.4 50 24.4C50 30.8 46.2 35.2 40.1 36.8L51.8 53.5H40.3L30.2 38H24.6V53.5H14.5V11.5ZM24.6 30.1H33.4C37.3 30.1 39.7 28.1 39.7 24.9C39.7 21.7 37.3 19.8 33.4 19.8H24.6V30.1Z"
        fill={glyphFill}
      />
    </svg>
  );
};

export interface BrandWordmarkProps {
  siteName?: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showOrigin?: boolean;
  className?: string;
}

/**
 * Lockup horizontal minimalista: monograma vectorial + tipografía limpia en dos pesos.
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  siteName = 'Revista Digital Alternativa',
  size = 'md',
  inverted = false,
  showOrigin = false,
  className = '',
}) => {
  const markSize = size === 'lg' ? 42 : size === 'sm' ? 28 : 34;
  const textClass =
    size === 'lg'
      ? 'text-[1.85rem] xl:text-[2.15rem]'
      : size === 'sm'
      ? 'text-base'
      : 'text-lg sm:text-[1.3rem]';

  // Destacar elegantemente la última palabra si tiene 3+ palabras
  const parts = siteName.trim().split(/\s+/);
  const hasAccentTail = parts.length >= 3;
  const mainText = hasAccentTail ? parts.slice(0, -1).join(' ') : siteName;
  const tailText = hasAccentTail ? parts[parts.length - 1] : '';

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <BrandMark size={markSize} title={siteName} rounded={size === 'lg' ? 'md' : 'sm'} />
      <span className="flex flex-col min-w-0">
        <span
          className={`font-display font-extrabold uppercase tracking-[-0.01em] leading-none whitespace-nowrap truncate ${textClass} ${
            inverted ? 'text-white' : 'text-[var(--editorial-ink)]'
          }`}
        >
          <span>{mainText}</span>
          {tailText && (
            <>
              {' '}
              <span className={inverted ? 'text-[#F87171]' : 'text-[var(--editorial-primary)]'}>
                {tailText}
              </span>
            </>
          )}
        </span>
        {showOrigin && (
          <span
            className={`mt-1 font-display text-[10px] font-semibold uppercase tracking-[0.16em] leading-none whitespace-nowrap ${
              inverted ? 'text-neutral-400' : 'text-[var(--editorial-muted)]'
            }`}
          >
            Flandes, Tolima · Colombia
          </span>
        )}
      </span>
    </span>
  );
};

/**
 * Dibuja el monograma vectorial oficial directamente en un Canvas 2D
 * (para tarjetas de cita descargables en PNG con nitidez máxima y cero borde blanco).
 */
export function drawBrandMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  options?: {
    primaryColor?: string;
    darkColor?: string;
    goldColor?: string;
    radius?: number;
  }
): void {
  const s = size / 64;
  const r = options?.radius ?? 6 * s;
  const darkColor = options?.darkColor || '#111113';
  const primaryColor = options?.primaryColor || '#C81E1E';
  const goldColor = options?.goldColor || '#EAB308';

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + size - r, y);
  ctx.quadraticCurveTo(x + size, y, x + size, y + r);
  ctx.lineTo(x + size, y + size - r);
  ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
  ctx.lineTo(x + r, y + size);
  ctx.quadraticCurveTo(x, y + size, x, y + size - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.clip();

  // Bloques estructurales
  ctx.fillStyle = darkColor;
  ctx.fillRect(x, y, 33 * s, 64 * s);
  ctx.fillStyle = goldColor;
  ctx.fillRect(x + 33 * s, y, 31 * s, 14 * s);
  ctx.fillStyle = primaryColor;
  ctx.fillRect(x + 33 * s, y + 14 * s, 31 * s, 50 * s);

  // Letra R geométrica (trazo evenodd idéntico al SVG oficial)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(x + 14.5 * s, y + 11.5 * s);
  ctx.lineTo(x + 34.5 * s, y + 11.5 * s);
  ctx.bezierCurveTo(
    x + 44.2 * s,
    y + 11.5 * s,
    x + 50 * s,
    y + 16.4 * s,
    x + 50 * s,
    y + 24.4 * s
  );
  ctx.bezierCurveTo(
    x + 50 * s,
    y + 30.8 * s,
    x + 46.2 * s,
    y + 35.2 * s,
    x + 40.1 * s,
    y + 36.8 * s
  );
  ctx.lineTo(x + 51.8 * s, y + 53.5 * s);
  ctx.lineTo(x + 40.3 * s, y + 53.5 * s);
  ctx.lineTo(x + 30.2 * s, y + 38 * s);
  ctx.lineTo(x + 24.6 * s, y + 38 * s);
  ctx.lineTo(x + 24.6 * s, y + 53.5 * s);
  ctx.lineTo(x + 14.5 * s, y + 53.5 * s);
  ctx.closePath();

  // Contra-forma interna de la R
  ctx.moveTo(x + 24.6 * s, y + 30.1 * s);
  ctx.lineTo(x + 33.4 * s, y + 30.1 * s);
  ctx.bezierCurveTo(
    x + 37.3 * s,
    y + 30.1 * s,
    x + 39.7 * s,
    y + 28.1 * s,
    x + 39.7 * s,
    y + 24.9 * s
  );
  ctx.bezierCurveTo(
    x + 39.7 * s,
    y + 21.7 * s,
    x + 37.3 * s,
    y + 19.8 * s,
    x + 33.4 * s,
    y + 19.8 * s
  );
  ctx.lineTo(x + 24.6 * s, y + 19.8 * s);
  ctx.closePath();

  ctx.fill('evenodd');
  ctx.restore();
}
