import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2 } from 'lucide-react';
import { DEFAULT_BRAND_LOGO_URL, resolveBrandLogoUrl } from '../lib/utils';
import { EditorialButton, EditorialModal, EditorialNotice } from './ui/EditorialPrimitives';

type QuoteCardTheme = 'ink' | 'paper' | 'crimson';
type QuoteCardFormat = 'square' | 'portrait';

interface QuoteShareModalProps {
  open: boolean;
  quoteText: string;
  quoteAuthor?: string;
  articleTitle: string;
  categoryName?: string;
  siteName: string;
  logoUrl?: string;
  primaryColor?: string;
  onClose: () => void;
}

const THEME_PALETTES: Record<
  QuoteCardTheme,
  {
    label: string;
    swatch: string;
    bgTop: string;
    bgBottom: string;
    gridLine: string;
    frameBorder: string;
    ruleColor: string;
    kickerColor: string;
    metaColor: string;
    quoteColor: string;
    quoteMarkColor: string;
    authorColor: string;
    accentBar: string;
    footerBg: string;
    titleColor: string;
    logoBorder: string;
  }
> = {
  ink: {
    label: 'Tinta',
    swatch: '#111214',
    bgTop: '#0E0F12',
    bgBottom: '#16171C',
    gridLine: 'rgba(255, 255, 255, 0.035)',
    frameBorder: 'rgba(255, 255, 255, 0.14)',
    ruleColor: 'rgba(255, 255, 255, 0.16)',
    kickerColor: '#FACC15',
    metaColor: '#9CA3AF',
    quoteColor: '#F7F4EC',
    quoteMarkColor: '#DC2626',
    authorColor: '#FFFFFF',
    accentBar: '#DC2626',
    footerBg: 'rgba(255, 255, 255, 0.035)',
    titleColor: '#E5E2D9',
    logoBorder: 'rgba(255, 255, 255, 0.22)',
  },
  paper: {
    label: 'Papel',
    swatch: '#F6F1E7',
    bgTop: '#F8F4EC',
    bgBottom: '#EFE8DA',
    gridLine: 'rgba(18, 18, 18, 0.04)',
    frameBorder: 'rgba(18, 18, 18, 0.16)',
    ruleColor: 'rgba(18, 18, 18, 0.18)',
    kickerColor: '#B91C1C',
    metaColor: '#57534E',
    quoteColor: '#121212',
    quoteMarkColor: '#B91C1C',
    authorColor: '#111111',
    accentBar: '#B91C1C',
    footerBg: 'rgba(18, 18, 18, 0.04)',
    titleColor: '#1C1917',
    logoBorder: 'rgba(18, 18, 18, 0.2)',
  },
  crimson: {
    label: 'Rojo',
    swatch: '#991B1B',
    bgTop: '#991B1B',
    bgBottom: '#5B0D0D',
    gridLine: 'rgba(255, 255, 255, 0.05)',
    frameBorder: 'rgba(255, 255, 255, 0.22)',
    ruleColor: 'rgba(255, 255, 255, 0.22)',
    kickerColor: '#FDE047',
    metaColor: 'rgba(255, 241, 242, 0.78)',
    quoteColor: '#FFFDF8',
    quoteMarkColor: '#FACC15',
    authorColor: '#FFFFFF',
    accentBar: '#FACC15',
    footerBg: 'rgba(0, 0, 0, 0.22)',
    titleColor: '#FFF5F5',
    logoBorder: 'rgba(255, 255, 255, 0.32)',
  },
};

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.trim().split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function loadImageWithCors(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadBrandLogoForCanvas(preferredUrl?: string): Promise<HTMLImageElement | null> {
  const resolved = resolveBrandLogoUrl(preferredUrl);
  const primary = await loadImageWithCors(resolved);
  if (primary) return primary;
  if (resolved !== DEFAULT_BRAND_LOGO_URL) {
    return loadImageWithCors(DEFAULT_BRAND_LOGO_URL);
  }
  return null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export const QuoteShareModal: React.FC<QuoteShareModalProps> = ({
  open,
  quoteText,
  quoteAuthor,
  articleTitle,
  categoryName,
  siteName,
  logoUrl,
  primaryColor = '#B91C1C',
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<QuoteCardTheme>('ink');
  const [format, setFormat] = useState<QuoteCardFormat>('square');
  const [previewUrl, setPreviewUrl] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (!open || !quoteText) return;
    let cancelled = false;

    const renderCard = async () => {
      try {
        if (typeof document !== 'undefined' && 'fonts' in document) {
          await document.fonts.ready;
        }
      } catch {
        // continuar con fuentes disponibles
      }
      const logoImg = await loadBrandLogoForCanvas(logoUrl);
      if (cancelled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const width = 1080;
      const height = format === 'portrait' ? 1350 : 1080;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const palette = THEME_PALETTES[theme];
      const padX = 84;
      const innerWidth = width - padX * 2;

      // 1. Fondo editorial con degradado sutil
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, palette.bgTop);
      bgGrad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Retícula sutil de prensa (textura arquitectónica)
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      for (let x = padX; x <= width - padX; x += 152) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x, height - 32);
        ctx.stroke();
      }

      // 3. Franja tricolor superior inspirada en el nuevo logo (negro · oro · rojo)
      ctx.fillStyle = '#0D0D0F';
      ctx.fillRect(0, 0, width, 14);
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(0, 14, width, 7);
      ctx.fillStyle = primaryColor || '#B91C1C';
      ctx.fillRect(0, 21, width, 9);

      // 4. Marco interior tipo pliego impreso
      ctx.strokeStyle = palette.frameBorder;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(42, 56, width - 84, height - 98);

      // 5. Cabecera folio superior (sección + marca editorial)
      const headerY = 112;
      const kickerText = (categoryName?.trim() || 'CITA DESTACADA').toUpperCase();
      ctx.fillStyle = palette.kickerColor;
      ctx.font = '800 24px "Barlow Condensed", system-ui, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(kickerText, padX, headerY);

      const folioRight = `${siteName.toUpperCase()} · FLANDES, TOLIMA`;
      ctx.fillStyle = palette.metaColor;
      ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
      const rightW = ctx.measureText(folioRight).width;
      ctx.fillText(folioRight, width - padX - rightW, headerY - 1);

      // Doble filete editorial bajo el folio
      ctx.strokeStyle = palette.ruleColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, headerY + 22);
      ctx.lineTo(width - padX, headerY + 22);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, headerY + 28);
      ctx.lineTo(width - padX, headerY + 28);
      ctx.stroke();

      // 6. Zona central de cita (tipografía balanceada dinámicamente)
      const footerHeight = 196;
      const footerTop = height - 42 - footerHeight;
      const quoteRegionTop = headerY + 56;
      const quoteRegionBottom = footerTop - 36;
      const availableQuoteHeight = quoteRegionBottom - quoteRegionTop;

      const cleanQuote = quoteText.trim().replace(/^[“"«]+|[”"»]+$/g, '');
      const maxLines = format === 'portrait' ? 11 : 8;
      let fontSize =
        cleanQuote.length > 260
          ? 38
          : cleanQuote.length > 180
          ? 44
          : cleanQuote.length > 110
          ? 52
          : 60;
      if (format === 'portrait' && cleanQuote.length <= 160) {
        fontSize += 4;
      }

      let lines: string[] = [];
      let lineHeight = Math.round(fontSize * 1.34);

      while (fontSize >= 32) {
        ctx.font = `500 ${fontSize}px "Source Serif 4", Georgia, serif`;
        lines = wrapCanvasLines(ctx, `${cleanQuote}”`, innerWidth).slice(0, maxLines);
        lineHeight = Math.round(fontSize * 1.34);
        const authorExtra = quoteAuthor?.trim() ? 86 : 16;
        const totalBlockHeight = 76 + lines.length * lineHeight + authorExtra;
        if (totalBlockHeight <= availableQuoteHeight) break;
        fontSize -= 2;
      }

      // Si el texto fue truncado al límite de líneas, añadir puntos suspensivos elegantes
      ctx.font = `500 ${fontSize}px "Source Serif 4", Georgia, serif`;
      const allLines = wrapCanvasLines(ctx, cleanQuote, innerWidth);
      const truncated = allLines.length > maxLines;
      if (truncated) {
        lines = allLines.slice(0, maxLines);
        lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:]+$/, '')}…”`;
      } else {
        lines = wrapCanvasLines(ctx, `${cleanQuote}”`, innerWidth);
      }

      const authorExtra = quoteAuthor?.trim() ? 84 : 0;
      const quoteContentHeight = 74 + lines.length * lineHeight + authorExtra;
      const startY =
        quoteRegionTop + Math.max(20, Math.round((availableQuoteHeight - quoteContentHeight) / 2));

      // Comilla de apertura escultórica
      ctx.fillStyle = palette.quoteMarkColor;
      ctx.font = '800 132px Georgia, serif';
      ctx.fillText('“', padX - 8, startY + 72);

      // Cuerpo de la cita en Source Serif 4
      ctx.fillStyle = palette.quoteColor;
      ctx.font = `500 ${fontSize}px "Source Serif 4", Georgia, serif`;
      let cursorY = startY + 104;
      for (const line of lines) {
        ctx.fillText(line, padX, cursorY);
        cursorY += lineHeight;
      }

      // Firma / atribución de la cita
      if (quoteAuthor?.trim()) {
        const barY = cursorY + 14;
        ctx.fillStyle = palette.accentBar;
        ctx.fillRect(padX, barY, 56, 4);

        ctx.fillStyle = palette.authorColor;
        ctx.font = '800 28px "Barlow Condensed", system-ui, sans-serif';
        ctx.fillText(quoteAuthor.trim().toUpperCase(), padX, barY + 42);
      }

      // 7. Pie editorial moderno con el nuevo logo oficial
      ctx.fillStyle = palette.footerBg;
      ctx.fillRect(43, footerTop, width - 86, footerHeight - 1);

      ctx.strokeStyle = palette.ruleColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(42, footerTop);
      ctx.lineTo(width - 42, footerTop);
      ctx.stroke();

      const logoSize = 114;
      const logoX = padX;
      const logoY = footerTop + Math.round((footerHeight - logoSize) / 2);

      // Marco limpio y sombra sutil para el logo
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, logoX, logoY, logoSize, logoSize, 8);
      ctx.fill();
      ctx.restore();

      if (logoImg) {
        ctx.save();
        drawRoundedRectPath(ctx, logoX, logoY, logoSize, logoSize, 8);
        ctx.clip();
        ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
        ctx.restore();
      } else {
        ctx.fillStyle = '#111111';
        ctx.font = '800 52px "Barlow Condensed", sans-serif';
        ctx.fillText('R', logoX + 38, logoY + 74);
      }

      ctx.strokeStyle = palette.logoBorder;
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, logoX, logoY, logoSize, logoSize, 8);
      ctx.stroke();

      // Texto de pie junto al logo (titular de la nota + medio)
      const textStartX = logoX + logoSize + 28;
      const footerTextWidth = width - padX - textStartX;

      ctx.fillStyle = palette.kickerColor;
      ctx.font = '700 18px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText('EN ESTA EDICIÓN', textStartX, logoY + 22);

      ctx.fillStyle = palette.titleColor;
      ctx.font = '700 28px "Barlow Condensed", system-ui, sans-serif';
      const titleLines = wrapCanvasLines(ctx, articleTitle, footerTextWidth).slice(0, 2);
      titleLines.forEach((tLine, idx) => {
        const displayLine =
          idx === 1 && wrapCanvasLines(ctx, articleTitle, footerTextWidth).length > 2
            ? `${tLine.replace(/[.,;:]+$/, '')}…`
            : tLine;
        ctx.fillText(displayLine, textStartX, logoY + 56 + idx * 32);
      });

      const domainHost =
        typeof window !== 'undefined' && window.location?.host
          ? window.location.host.replace(/^www\./, '')
          : 'revistadigitalalternativa.com';
      ctx.fillStyle = palette.metaColor;
      ctx.font = '500 16px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText(
        `${siteName} · Periodismo independiente`,
        textStartX,
        logoY + logoSize - 4
      );
      if (footerTextWidth > 540 && domainHost.length <= 36) {
        // Sello discreto inferior derecho
        const hostW = ctx.measureText(domainHost).width;
        if (hostW < 280) {
          ctx.fillText(domainHost, width - padX - hostW, logoY + 22);
        }
      }

      // Franja inferior fina de cierre
      ctx.fillStyle = primaryColor || '#B91C1C';
      ctx.fillRect(0, height - 10, width, 10);

      try {
        setPreviewUrl(canvas.toDataURL('image/png'));
      } catch {
        setShareNote('No se pudo generar la vista previa de imagen en este navegador.');
      }
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, quoteText, quoteAuthor, articleTitle, categoryName, siteName, logoUrl, primaryColor, theme, format]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `cita-${format === 'portrait' ? '4x5' : '1x1'}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyQuote = async () => {
    const attribution = quoteAuthor?.trim() ? ` — ${quoteAuthor.trim()}` : '';
    const payload = `“${quoteText.trim()}”${attribution}\n${articleTitle} · ${siteName}`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setShareNote('No se pudo copiar el texto automáticamente.');
    }
  };

  const handleNativeShare = async () => {
    setShareNote('');
    const canvas = canvasRef.current;
    if (!canvas || !navigator.share) {
      handleDownload();
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        const file = new File([blob], 'cita-revista-alternativa.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: articleTitle,
            text: `“${quoteText}”`,
            files: [file],
          });
        } else {
          await navigator.share({
            title: articleTitle,
            text: `“${quoteText}” — ${siteName}`,
          });
        }
      } catch {
        setShareNote('Puedes descargar la imagen PNG directamente con el botón de descarga.');
      }
    }, 'image/png');
  };

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      kicker="Estudio de citas · Redes sociales"
      title="Tarjeta de cita editorial"
    >
      <canvas ref={canvasRef} className="hidden" />

      {/* Controles de estilo y formato */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
        <div className="space-y-1.5">
          <span className="block font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-muted)]">
            Estilo visual
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(['ink', 'paper', 'crimson'] as const).map((tKey) => {
              const item = THEME_PALETTES[tKey];
              const active = theme === tKey;
              return (
                <button
                  key={tKey}
                  type="button"
                  onClick={() => setTheme(tKey)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-sm border font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
                      : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] hover:border-[var(--editorial-ink)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 rounded-xs border border-black/25 shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-muted)]">
            Formato de exportación
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['square', '1:1 Feed'],
                ['portrait', '4:5 Vertical'],
              ] as const
            ).map(([fKey, label]) => {
              const active = format === fKey;
              return (
                <button
                  key={fKey}
                  type="button"
                  onClick={() => setFormat(fKey)}
                  className={`px-2.5 py-2 rounded-sm border font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    active
                      ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
                      : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] hover:border-[var(--editorial-ink)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vista previa de la tarjeta */}
      {previewUrl && (
        <div className="rounded-md overflow-hidden border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface-subtle)] p-2 flex items-center justify-center">
          <img
            src={previewUrl}
            alt="Vista previa de tarjeta de cita con logo oficial"
            className="w-full max-h-[430px] object-contain block shadow-md"
          />
        </div>
      )}

      {/* Acciones */}
      <div className="flex flex-wrap gap-2.5 pt-1">
        <EditorialButton onClick={handleDownload} size="md" className="flex-1 min-w-[160px]">
          <Download className="w-4 h-4" />
          <span>Descargar PNG</span>
        </EditorialButton>
        <EditorialButton variant="secondary" size="md" onClick={handleCopyQuote}>
          {copiedText ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          <span>{copiedText ? 'Copiada' : 'Copiar texto'}</span>
        </EditorialButton>
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <EditorialButton variant="secondary" size="md" onClick={handleNativeShare}>
            <Share2 className="w-4 h-4" />
            <span>Compartir</span>
          </EditorialButton>
        )}
      </div>
      {shareNote && <EditorialNotice>{shareNote}</EditorialNotice>}
    </EditorialModal>
  );
};
