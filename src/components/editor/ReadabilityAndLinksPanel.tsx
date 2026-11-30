import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Image as ImageIcon, X } from 'lucide-react';
import { ContentBlock } from '../../types/editorial';
import { sanitizeExternalUrl } from '../../lib/utils';

interface ReadabilityAndLinksPanelProps {
  title: string;
  subtitle: string;
  coverImage: string;
  coverAlt: string;
  blocks: ContentBlock[];
  onFocusBlock: (blockIndex: number) => void;
  onClose: () => void;
}

function countSpanishSyllables(word: string): number {
  const clean = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zñ]/g, '');
  if (!clean) return 0;
  const vowelGroups = clean.match(/[aeiou]+/g);
  return Math.max(1, vowelGroups ? vowelGroups.length : 1);
}

function collectBlockText(b: ContentBlock): string {
  const parts: string[] = [];
  if (b.text) parts.push(b.text);
  if (b.calloutTitle) parts.push(b.calloutTitle);
  if (b.listItems) parts.push(b.listItems.join('. '));
  if (b.timelineEntries) parts.push(b.timelineEntries.map((t) => `${t.title}. ${t.detail}`).join('. '));
  if (b.columns) parts.push(b.columns.map((c) => `${c.title || ''} ${c.body}`).join('. '));
  if (b.pollQuestion) parts.push(b.pollQuestion);
  return parts.join(' ');
}

export const ReadabilityAndLinksPanel: React.FC<ReadabilityAndLinksPanelProps> = ({
  title,
  subtitle,
  coverImage,
  coverAlt,
  blocks,
  onFocusBlock,
  onClose,
}) => {
  const analysis = useMemo(() => {
    const rawProse = [title, subtitle, ...blocks.map(collectBlockText)].filter(Boolean).join('. ');
    const words = rawProse
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean);
    const sentences = rawProse
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2);

    const totalWords = words.length;
    const totalSentences = Math.max(1, sentences.length);
    const totalSyllables = words.reduce((acc, w) => acc + countSpanishSyllables(w), 0);
    const avgWordsPerSentence = totalWords / totalSentences;
    const avgSyllablesPerWord = totalWords > 0 ? totalSyllables / totalWords : 1.8;

    // Fórmula de Szigriszt-Pazos (Flesch adaptado al español)
    const rawScore = 206.835 - 62.3 * avgSyllablesPerWord - avgWordsPerSentence;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    let levelLabel = 'Normal (prensa general)';
    let levelTone: 'good' | 'warn' | 'hard' = 'good';
    if (score >= 70) {
      levelLabel = 'Ágil y muy clara';
    } else if (score >= 55) {
      levelLabel = 'Lectura periodística equilibrada';
    } else if (score >= 40) {
      levelLabel = 'Densa (recomendable acortar frases)';
      levelTone = 'warn';
    } else {
      levelLabel = 'Muy compleja (conviene dividir párrafos)';
      levelTone = 'hard';
    }

    const paragraphsCount = blocks.filter((b) => b.type === 'paragraph' && b.text?.trim()).length;
    const longParagraphIndexes: number[] = [];
    const missingAltBlocks: Array<{ index: number; label: string }> = [];
    const linksAudit: Array<{ blockIndex: number; label: string; url: string; valid: boolean }> = [];

    blocks.forEach((b, idx) => {
      if (b.type === 'paragraph' && (b.text || '').split(/\s+/).filter(Boolean).length > 120) {
        longParagraphIndexes.push(idx);
      }
      if (b.type === 'image' && b.imageUrl?.trim() && !(b.imageAlt || '').trim()) {
        missingAltBlocks.push({ index: idx, label: `Bloque #${idx + 1} (imagen sin texto alternativo)` });
      }
      const textSources = [b.text || '', ...(b.listItems || [])].join('\n');
      const mdLinkRe = /\[([^\]]+)\]\(([^)]+)\)/g;
      let match: RegExpExecArray | null;
      while ((match = mdLinkRe.exec(textSources)) !== null) {
        const href = match[2].trim();
        linksAudit.push({
          blockIndex: idx,
          label: match[1],
          url: href,
          valid: Boolean(sanitizeExternalUrl(href)),
        });
      }
    });

    const missingCoverAlt = Boolean(coverImage.trim()) && !coverAlt.trim();

    return {
      score,
      levelLabel,
      levelTone,
      totalWords,
      totalSentences: sentences.length,
      paragraphsCount,
      avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
      longParagraphIndexes,
      missingCoverAlt,
      missingAltBlocks,
      linksAudit,
    };
  }, [title, subtitle, coverImage, coverAlt, blocks]);

  const invalidLinks = analysis.linksAudit.filter((l) => !l.valid);
  const altIssuesCount = (analysis.missingCoverAlt ? 1 : 0) + analysis.missingAltBlocks.length;

  return (
    <section
      aria-label="Auditoría de legibilidad, enlaces y accesibilidad"
      className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-3">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
            Control de calidad antes de publicar
          </p>
          <h3 className="font-display text-lg font-extrabold uppercase tracking-tight">
            Legibilidad en español, enlaces y accesibilidad
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel de legibilidad"
          className="p-1.5 rounded-full hover:bg-[var(--editorial-surface)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Índice Szigriszt
          </p>
          <p className="font-tabular text-2xl font-extrabold text-[var(--editorial-ink)]">
            {analysis.totalWords < 15 ? '—' : `${analysis.score}/100`}
          </p>
          <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">
            {analysis.totalWords < 15 ? 'Escribe al menos 15 palabras' : analysis.levelLabel}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Palabras
          </p>
          <p className="font-tabular text-2xl font-extrabold">{analysis.totalWords}</p>
          <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">
            {analysis.paragraphsCount} párrafos
          </p>
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Oraciones
          </p>
          <p className="font-tabular text-2xl font-extrabold">{analysis.totalSentences}</p>
          <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">
            ~{analysis.avgWordsPerSentence} pal/frase
          </p>
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Texto alt en fotos
          </p>
          <p className={`font-tabular text-2xl font-extrabold ${altIssuesCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {altIssuesCount === 0 ? 'OK' : `${altIssuesCount} falt.`}
          </p>
          <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">Accesibilidad lectores</p>
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3">
          <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Enlaces detectados
          </p>
          <p className={`font-tabular text-2xl font-extrabold ${invalidLinks.length > 0 ? 'text-red-600' : ''}`}>
            {analysis.linksAudit.length}
          </p>
          <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">
            {invalidLinks.length > 0 ? `${invalidLinks.length} con URL inválida` : 'Todos bien formados'}
          </p>
        </div>
      </div>

      {/* Observaciones accionables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3.5 space-y-2">
          <p className="font-display font-bold uppercase tracking-wider flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Imágenes y párrafos extensos</span>
          </p>
          {analysis.missingCoverAlt && (
            <p className="text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>La imagen de portada aún no tiene descripción alternativa (alt).</span>
            </p>
          )}
          {analysis.missingAltBlocks.map((item) => (
            <button
              key={item.index}
              type="button"
              onClick={() => onFocusBlock(item.index)}
              className="block text-left text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
            >
              • {item.label} (ir al bloque)
            </button>
          ))}
          {analysis.longParagraphIndexes.map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onFocusBlock(idx)}
              className="block text-left text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer"
            >
              • Bloque #{idx + 1} supera 120 palabras: considera dividirlo en dos párrafos.
            </button>
          ))}
          {!analysis.missingCoverAlt &&
            analysis.missingAltBlocks.length === 0 &&
            analysis.longParagraphIndexes.length === 0 && (
              <p className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sin alertas en imágenes ni extensión de párrafos.</span>
              </p>
            )}
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3.5 space-y-2">
          <p className="font-display font-bold uppercase tracking-wider flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Auditoría de hipervínculos</span>
          </p>
          {analysis.linksAudit.length === 0 ? (
            <p className="text-[var(--editorial-muted)]">
              No se detectaron enlaces en sintaxis [texto](https://...) dentro de los bloques.
            </p>
          ) : (
            <ul className="space-y-1 max-h-28 overflow-y-auto">
              {analysis.linksAudit.map((l, i) => (
                <li key={`${l.blockIndex}_${i}`} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onFocusBlock(l.blockIndex)}
                    className={`truncate text-left hover:underline cursor-pointer ${
                      l.valid ? 'text-[var(--editorial-ink)]' : 'text-red-600 font-semibold'
                    }`}
                  >
                    Bloque #{l.blockIndex + 1}: {l.label} ({l.url})
                  </button>
                  <span className="shrink-0 font-display text-[10px] font-bold uppercase">
                    {l.valid ? 'Válido' : 'Revisar'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
