import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useMediaPlayer } from '../context/MediaPlayerContext';

export const ScrollToTopButton: React.FC = () => {
  const { currentTrack } = useMediaPlayer();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 560;
      setVisible((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Volver arriba"
      title="Volver arriba"
      className={`print-hidden fixed left-4 sm:left-6 z-30 inline-flex items-center gap-1.5 h-10 px-3 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface)]/95 text-[var(--editorial-ink)] hover:border-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] shadow-md backdrop-blur-xs font-display text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-all duration-150 ${
        currentTrack ? 'bottom-24' : 'bottom-5'
      }`}
    >
      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">Subir</span>
    </button>
  );
};
