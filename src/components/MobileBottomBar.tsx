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
      className={`print-hidden md:hidden fixed inset-x-0 z-30 border-t border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)]/96 backdrop-blur-md transition-all ${
        currentTrack ? 'bottom-[68px]' : 'bottom-0'
      }`}
    >
      <div className="grid grid-cols-4 h-14 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                item.active
                  ? 'text-[var(--editorial-primary)]'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
