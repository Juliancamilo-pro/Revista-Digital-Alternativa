import React from 'react';
import { Bookmark, Home, Newspaper, Search } from 'lucide-react';
import { useMediaPlayer } from '../context/MediaPlayerContext';
import { useSite } from '../context/SiteContext';

export const MobileBottomBar: React.FC = () => {
  const { currentPath, readingMode, navigate, setCommandPaletteOpen, setBriefingModalOpen } = useSite();
  const { currentTrack } = useMediaPlayer();

  if (readingMode) return null;
  const pathname = currentPath.split('?')[0].replace(/\/+$/, '') || '/';

  // Evitar superposición sobre espacios de trabajo complejos de administración o editor
  if (pathname === '/admin' || pathname === '/colaborador-panel') return null;

  const items = [
    {
      id: 'home',
      label: 'Portada',
      icon: Home,
      active: pathname === '/',
      onClick: () => navigate('/'),
    },
    {
      id: 'explore',
      label: 'Explorar',
      icon: Search,
      active: pathname === '/buscar',
      onClick: () => setCommandPaletteOpen(true),
    },
    {
      id: 'briefing',
      label: 'Resumen',
      icon: Newspaper,
      active: false,
      onClick: () => setBriefingModalOpen(true),
    },
    {
      id: 'library',
      label: 'Biblioteca',
      icon: Bookmark,
      active: pathname === '/favoritos',
      onClick: () => navigate('/favoritos'),
    },
  ];

  return (
    <nav
      aria-label="Navegación rápida móvil"
      className={`print-hidden md:hidden fixed inset-x-0 z-30 border-t border-[var(--editorial-border)] bg-[var(--editorial-paper)]/92 backdrop-blur-lg transition-all ${
        currentTrack ? 'bottom-[68px]' : 'bottom-0'
      }`}
    >
      <div className="grid grid-cols-4 h-[56px] max-w-lg mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-display font-semibold tracking-[0.02em] cursor-pointer transition-colors ${
                item.active
                  ? 'text-[var(--editorial-primary)]'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-5 h-[2px] rounded-b-full bg-[var(--editorial-primary)]"
                />
              )}
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={item.active ? 2.2 : 1.75} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
