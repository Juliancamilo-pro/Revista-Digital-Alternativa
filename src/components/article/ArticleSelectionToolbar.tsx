import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Copy, Quote } from 'lucide-react';
import { addReaderHighlight } from '../../lib/readerHighlights';
import { Post } from '../../types/editorial';

interface ArticleSelectionToolbarProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  post: Post;
  authorName: string;
  siteName: string;
  onCreateQuoteCard: (selectedText: string) => void;
}

interface SelectionPopoverState {
  text: string;
  top: number;
  left: number;
}

export const ArticleSelectionToolbar: React.FC<ArticleSelectionToolbarProps> = ({
  containerRef,
  post,
  authorName,
  siteName,
  onCreateQuoteCard,
}) => {
  const [selectionState, setSelectionState] = useState<SelectionPopoverState | null>(null);
  const [feedback, setFeedback] = useState<'saved' | 'copied' | null>(null);

  useEffect(() => {
    const updateFromSelection = () => {
      const container = containerRef.current;
      if (!container) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelectionState(null);
        return;
      }

      const range = sel.getRangeAt(0);
      const ancestor = range.commonAncestorContainer;
      const ancestorEl = ancestor.nodeType === Node.TEXT_NODE ? ancestor.parentElement : (ancestor as HTMLElement | null);
      if (!ancestorEl || !container.contains(ancestorEl)) {
        setSelectionState(null);
        return;
      }

      const text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 12 || text.length > 500) {
        setSelectionState(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setSelectionState(null);
        return;
      }

      const top = Math.max(12, rect.top - 52);
      const rawLeft = rect.left + rect.width / 2;
      const clampedLeft = Math.min(window.innerWidth - 150, Math.max(150, rawLeft));
      setSelectionState({ text, top, left: clampedLeft });
    };

    const handleMouseUp = () => {
      window.setTimeout(updateFromSelection, 10);
    };

    const handleScroll = () => {
      setSelectionState(null);
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keyup', handleMouseUp);
    document.addEventListener('touchend', handleMouseUp);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keyup', handleMouseUp);
      document.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [containerRef]);

  if (!selectionState) return null;

  const handleSaveHighlight = () => {
    addReaderHighlight({
      postId: post.id,
      slug: post.slug,
      postTitle: post.title,
      authorName,
      categoryName: post.categoryName,
      quote: selectionState.text,
    });
    setFeedback('saved');
    window.setTimeout(() => {
      setFeedback(null);
      setSelectionState(null);
      window.getSelection()?.removeAllRanges();
    }, 950);
  };

  const handleCopyWithSource = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const formatted = `«${selectionState.text}» — ${authorName}, ${siteName}${url ? ` (${url})` : ''}`;
    try {
      await navigator.clipboard.writeText(formatted);
      setFeedback('copied');
      window.setTimeout(() => {
        setFeedback(null);
        setSelectionState(null);
        window.getSelection()?.removeAllRanges();
      }, 950);
    } catch {
      setSelectionState(null);
    }
  };

  const handleQuoteCard = () => {
    const text = selectionState.text;
    setSelectionState(null);
    window.getSelection()?.removeAllRanges();
    onCreateQuoteCard(text);
  };

  return (
    <div
      role="toolbar"
      aria-label="Acciones para el texto seleccionado"
      onMouseDown={(e) => e.preventDefault()}
      style={{
        top: `${selectionState.top}px`,
        left: `${selectionState.left}px`,
        transform: 'translateX(-50%)',
      }}
      className="print-hidden fixed z-50 flex items-center divide-x divide-white/15 rounded-sm bg-[#111112] text-[#F4F1EA] border border-white/15 shadow-2xl overflow-hidden"
    >
      <button
        type="button"
        onClick={handleSaveHighlight}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-display font-bold uppercase tracking-wider hover:bg-[var(--editorial-primary)] text-white cursor-pointer transition-colors whitespace-nowrap"
      >
        {feedback === 'saved' ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
        ) : (
          <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{feedback === 'saved' ? 'Guardada' : 'Guardar cita'}</span>
      </button>
      <button
        type="button"
        onClick={handleQuoteCard}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-display font-bold uppercase tracking-wider hover:bg-white/10 text-white cursor-pointer transition-colors whitespace-nowrap"
      >
        <Quote className="w-3.5 h-3.5 text-[#FCA5A5]" aria-hidden="true" />
        <span>Tarjeta</span>
      </button>
      <button
        type="button"
        onClick={handleCopyWithSource}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-display font-bold uppercase tracking-wider hover:bg-white/10 text-white cursor-pointer transition-colors whitespace-nowrap"
      >
        {feedback === 'copied' ? (
          <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
        ) : (
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{feedback === 'copied' ? 'Copiada' : 'Copiar fuente'}</span>
      </button>
    </div>
  );
};
