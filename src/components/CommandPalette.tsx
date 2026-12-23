import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  Copy,
  FileText,
  FolderOpen,
  Gauge,
  HeartHandshake,
  History,
  Keyboard,
  Lock,
  MapPin,
  Moon,
  Newspaper,
  Printer,
  Search,
  Shield,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useDataSaver } from '../context/DataSaverContext';
import { useSite } from '../context/SiteContext';
import { getReadingHistory } from '../lib/readingHistory';
import { EDITORIAL_REGIONS } from './TolimaColombiaMap';
import { EDITORIAL_EASE, useEditorialMotionDisabled } from './ui/EditorialMotion';

interface PaletteActionItem {
  id: string;
  group: 'Artículos' | 'Secciones y territorios' | 'Voces y autores' | 'Acciones del sistema';
  title: string;
  subtitle?: string;
  meta?: string;
  icon: React.ReactNode;
  run: () => void;
}

const RECENT_QUERIES_KEY = 'revista_cmd_recent_queries_v1';

function normalize(val: string): string {
  return val
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function loadRecentQueries(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_QUERIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentQuery(q: string): void {
  const clean = q.trim();
  if (clean.length < 2) return;
  try {
    const existing = loadRecentQueries().filter((item) => item.toLowerCase() !== clean.toLowerCase());
    localStorage.setItem(RECENT_QUERIES_KEY, JSON.stringify([clean, ...existing].slice(0, 5)));
  } catch {
    // Ignorar en navegación privada
  }
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    publishedPosts,
    categories,
    collaborators,
    adminIdentities,
    paperTheme,
    setPaperTheme,
    navigate,
    setAuthModalOpen,
    setBriefingModalOpen,
  } = useSite();
  const { firebaseUser, isAdmin, isCollaborator } = useAuth();
  const { isDataSaverActive, setMode: setDataSaverMode } = useDataSaver();
  const motionDisabled = useEditorialMotionDisabled();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          if (!commandPaletteOpen) return;
        }
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    setQuery('');
    setSelectedIndex(0);
    setRecentQueries(loadRecentQueries());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [commandPaletteOpen]);

  const closeAndRun = (fn: () => void, saveQuery = false) => {
    if (saveQuery && query.trim().length >= 2) {
      saveRecentQuery(query.trim());
    }
    setCommandPaletteOpen(false);
    fn();
  };

  const items = useMemo<PaletteActionItem[]>(() => {
    const q = normalize(query.trim());
    const list: PaletteActionItem[] = [];

    // 1. Artículos publicados (o historial reciente si no hay búsqueda)
    if (!q) {
      const history = getReadingHistory().slice(0, 2);
      for (const h of history) {
        list.push({
          id: `hist_${h.postId}`,
          group: 'Artículos',
          title: h.title,
          subtitle: `${h.categoryName} · ${h.authorName}`,
          meta: `${h.progress}% leído`,
          icon: <History className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
          run: () => navigate(`/articulo/${h.slug}`),
        });
      }
      for (const post of publishedPosts.slice(0, 4)) {
        if (history.some((h) => h.postId === post.id)) continue;
        list.push({
          id: `post_${post.id}`,
          group: 'Artículos',
          title: post.title,
          subtitle: `${post.categoryName} · ${post.authorName}`,
          meta: `${post.readTimeMinutes || 4} min`,
          icon: <FileText className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
          run: () => navigate(`/articulo/${post.slug}`),
        });
      }
    } else {
      const matchedPosts = publishedPosts
        .filter((p) => {
          const hay = normalize(`${p.title} ${p.subtitle || ''} ${p.authorName} ${p.categoryName} ${(p.tags || []).join(' ')} ${p.regionTag || ''}`);
          return hay.includes(q);
        })
        .slice(0, 6);

      for (const post of matchedPosts) {
        list.push({
          id: `post_${post.id}`,
          group: 'Artículos',
          title: post.title,
          subtitle: `${post.categoryName} · ${post.authorName}`,
          meta: `${post.readTimeMinutes || 4} min`,
          icon: <FileText className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
          run: () => navigate(`/articulo/${post.slug}`),
        });
      }
    }

    // 2. Secciones y territorios
    const catMatches = categories
      .filter((c) => !q || normalize(c.name).includes(q) || normalize(c.slug).includes(q))
      .slice(0, q ? 4 : 3);
    for (const cat of catMatches) {
      list.push({
        id: `cat_${cat.id}`,
        group: 'Secciones y territorios',
        title: cat.name,
        subtitle: 'Sección editorial',
        icon: <Compass className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => navigate(`/categoria/${cat.slug}`),
      });
    }

    if (!q || normalize('expedientes abiertos casos derechos peticion').includes(q)) {
      list.push({
        id: 'route_expedientes',
        group: 'Secciones y territorios',
        title: 'Expedientes abiertos',
        subtitle: 'Seguimiento documentado y días sin respuesta',
        icon: <FolderOpen className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/expedientes'),
      });
    }

    if (!q || normalize('portada semana ediciones archivo impreso').includes(q)) {
      list.push({
        id: 'route_ediciones',
        group: 'Secciones y territorios',
        title: 'Portada de la semana y archivo',
        subtitle: 'Ediciones numeradas de Revista Digital Alternativa',
        icon: <Newspaper className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/ediciones'),
      });
    }

    if (!q || normalize('flandes tolima voces territorio capital musical regiones').includes(q)) {
      list.push({
        id: 'route_tolima',
        group: 'Secciones y territorios',
        title: 'Flandes y Tolima · Voces del territorio',
        subtitle: 'Mapa de los 47 municipios y testimonios ciudadanos',
        icon: <MapPin className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/tolima'),
      });
    }

    if (q) {
      for (const reg of EDITORIAL_REGIONS.filter((r) => normalize(r.label).includes(q) || r.keywords.some((k) => normalize(k).includes(q))).slice(0, 2)) {
        list.push({
          id: `reg_${reg.id}`,
          group: 'Secciones y territorios',
          title: reg.label,
          subtitle: `Buscar cobertura en ${reg.zone}`,
          icon: <MapPin className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
          run: () => navigate(`/buscar?q=${encodeURIComponent(reg.shortLabel)}`),
        });
      }
    }

    // 3. Voces y autores
    const authorCandidates: Array<{ id: string; name: string; role: string }> = [
      { id: 'owner', name: adminIdentities.owner.name, role: adminIdentities.owner.roleTitle || 'Dirección editorial' },
      { id: 'magazine', name: adminIdentities.magazine.name, role: adminIdentities.magazine.roleTitle || 'Medio editor' },
      ...collaborators
        .filter((c) => c.status === 'active')
        .map((c) => ({
          id: c.uid,
          name: c.name,
          role: c.outletType === 'medio' ? 'Medio colaborador' : 'Periodista / Columnista',
        })),
    ];

    const matchedAuthors = authorCandidates
      .filter((a) => (q ? normalize(`${a.name} ${a.role}`).includes(q) : false))
      .slice(0, 3);

    for (const a of matchedAuthors) {
      list.push({
        id: `author_${a.id}`,
        group: 'Voces y autores',
        title: a.name,
        subtitle: a.role,
        icon: <Users className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => navigate(`/colaborador/${a.id}`),
      });
    }

    // 4. Acciones del sistema
    const nextPaperTheme = paperTheme === 'paper' ? 'sepia' : paperTheme === 'sepia' ? 'dark' : 'paper';
    const nextPaperLabel =
      nextPaperTheme === 'sepia'
        ? 'Cambiar a papel Sepia (lectura cálida)'
        : nextPaperTheme === 'dark'
        ? 'Cambiar a modo tinta oscura'
        : 'Cambiar a papel editorial claro';

    const systemActions: PaletteActionItem[] = [
      {
        id: 'sys_briefing',
        group: 'Acciones del sistema',
        title: 'Abrir Resumen del día en 2 minutos',
        subtitle: 'Las 5 claves de la edición con lectura en voz alta',
        icon: <Clock className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => setBriefingModalOpen(true),
      },
      {
        id: 'sys_paper',
        group: 'Acciones del sistema',
        title: nextPaperLabel,
        subtitle: `Superficie actual: ${paperTheme === 'paper' ? 'Papel' : paperTheme === 'sepia' ? 'Sepia' : 'Noche'}`,
        icon:
          paperTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />
          ),
        run: () => setPaperTheme(nextPaperTheme),
      },
      {
        id: 'sys_saver',
        group: 'Acciones del sistema',
        title: isDataSaverActive ? 'Desactivar ahorro de datos' : 'Activar modo ahorro de datos',
        subtitle: isDataSaverActive ? 'Cargar imágenes y animaciones completas' : 'Reducir consumo móvil y difuminados',
        icon: <Gauge className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => setDataSaverMode(isDataSaverActive ? 'off' : 'on'),
      },
      {
        id: 'sys_bookmarks',
        group: 'Acciones del sistema',
        title: 'Biblioteca personal: Guardados e historial',
        subtitle: 'Artículos reservados y progreso de lectura',
        icon: <Bookmark className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => navigate('/favoritos'),
      },
      {
        id: 'sys_tips',
        group: 'Acciones del sistema',
        title: 'Buzón seguro de pistas editoriales',
        subtitle: 'Envío confidencial sin registro obligatorio',
        icon: <Lock className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/buzon-seguro'),
      },
      {
        id: 'sys_support',
        group: 'Acciones del sistema',
        title: 'Apoyar el periodismo independiente',
        subtitle: 'Transparencia financiera y aportes voluntarios',
        icon: <HeartHandshake className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => navigate('/apoyar'),
      },
      {
        id: 'sys_how',
        group: 'Acciones del sistema',
        title: 'Cómo trabajamos y verificación',
        subtitle: 'Estándares editoriales y fe de erratas',
        icon: <BookOpen className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => navigate('/como-trabajamos'),
      },
      {
        id: 'sys_copy_link',
        group: 'Acciones del sistema',
        title: 'Copiar enlace de esta página',
        subtitle: 'Copia la dirección actual al portapapeles',
        icon: <Copy className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => {
          try {
            void navigator.clipboard?.writeText(window.location.href);
          } catch {
            // Ignorar si portapapeles no está disponible
          }
        },
      },
      {
        id: 'sys_print',
        group: 'Acciones del sistema',
        title: 'Imprimir o guardar en PDF',
        subtitle: 'Formato limpio de lectura en papel',
        icon: <Printer className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => {
          setTimeout(() => window.print(), 120);
        },
      },
      {
        id: 'sys_shortcuts',
        group: 'Acciones del sistema',
        title: 'Ver atajos de teclado',
        subtitle: 'Guía rápida para navegar con teclado (?)',
        icon: <Keyboard className="w-4 h-4 text-[var(--editorial-muted)]" aria-hidden="true" />,
        run: () => {
          window.dispatchEvent(new CustomEvent('rda:open-shortcuts'));
        },
      },
    ];

    if (isAdmin) {
      systemActions.unshift({
        id: 'sys_admin',
        group: 'Acciones del sistema',
        title: 'Abrir Sala de Dirección (Panel Admin)',
        subtitle: 'Edición, moderación, temas y configuración',
        icon: <Shield className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/admin'),
      });
    }
    if (isCollaborator) {
      systemActions.unshift({
        id: 'sys_collab',
        group: 'Acciones del sistema',
        title: 'Abrir Mesa de Redacción (Mi Panel)',
        subtitle: 'Mis publicaciones, estadísticas y chat interno',
        icon: <UserCheck className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/colaborador-panel'),
      });
    }
    if (isAdmin || isCollaborator) {
      systemActions.unshift({
        id: 'sys_ai_lab',
        group: 'Acciones del sistema',
        title: 'Abrir Laboratorio Editorial IA',
        subtitle: 'Asistente, evaluador, documentos, transcripción y traductor en vivo',
        icon: <FileText className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => navigate('/laboratorio'),
      });
    }
    if (!firebaseUser) {
      systemActions.push({
        id: 'sys_login',
        group: 'Acciones del sistema',
        title: 'Ingresar o crear cuenta',
        subtitle: 'Acceso para lectores, colaboradores y dirección',
        icon: <UserCheck className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />,
        run: () => setAuthModalOpen(true),
      });
    }

    for (const action of systemActions) {
      if (!q || normalize(`${action.title} ${action.subtitle || ''}`).includes(q)) {
        list.push(action);
      }
    }

    return list;
  }, [
    query,
    publishedPosts,
    categories,
    collaborators,
    adminIdentities,
    paperTheme,
    isDataSaverActive,
    isAdmin,
    isCollaborator,
    firebaseUser,
    navigate,
    setPaperTheme,
    setBriefingModalOpen,
    setDataSaverMode,
    setAuthModalOpen,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setCommandPaletteOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[selectedIndex]) {
        closeAndRun(items[selectedIndex].run, true);
      } else if (query.trim()) {
        const clean = query.trim();
        closeAndRun(() => navigate(`/buscar?q=${encodeURIComponent(clean)}`), true);
      }
    }
  };

  const groups: Array<PaletteActionItem['group']> = [
    'Artículos',
    'Secciones y territorios',
    'Voces y autores',
    'Acciones del sistema',
  ];

  const paletteMarkup = (
    <div
      className="w-full max-w-2xl rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] shadow-2xl overflow-hidden"
      onKeyDown={handleKeyDown}
    >
      <div className="tricolor-hairline" aria-hidden="true" />
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--editorial-border)] bg-[var(--editorial-paper)]">
        <Search className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar artículos, autores, regiones del Tolima o acciones..."
          aria-label="Explorador rápido de la revista"
          className="flex-1 bg-transparent text-sm sm:text-base font-editorial text-[var(--editorial-ink)] placeholder:text-[var(--editorial-muted)] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="p-1 text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(false)}
          className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-sm border border-[var(--editorial-border)] font-tabular text-[10px] uppercase text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer"
        >
          ESC
        </button>
      </div>

      {!query && recentQueries.length > 0 && (
        <div className="px-4 py-2 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            Recientes:
          </span>
          {recentQueries.map((rq) => (
            <button
              key={rq}
              type="button"
              onClick={() => setQuery(rq)}
              className="font-editorial text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] underline decoration-[var(--editorial-border)] underline-offset-2 cursor-pointer"
            >
              {rq}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--editorial-border)]">
        {items.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
              Sin coincidencias rápidas para «{query}»
            </p>
            <button
              type="button"
              onClick={() => closeAndRun(() => navigate(`/buscar?q=${encodeURIComponent(query.trim())}`), true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[var(--editorial-primary)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <span>Buscar en el archivo completo</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          groups.map((group) => {
            const groupItems = items.filter((item) => item.group === group);
            if (groupItems.length === 0) return null;
            return (
              <div key={group} className="py-2">
                <p className="px-4 py-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  {group}
                </p>
                {groupItems.map((item) => {
                  const globalIdx = items.findIndex((x) => x.id === item.id);
                  const active = globalIdx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      onClick={() => closeAndRun(item.run, true)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--editorial-primary)]/10 text-[var(--editorial-ink)]'
                          : 'hover:bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0">{item.icon}</span>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold leading-snug truncate">
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-xs text-[var(--editorial-muted)] truncate">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.meta && (
                          <span className="font-tabular text-[11px] text-[var(--editorial-muted)]">
                            {item.meta}
                          </span>
                        )}
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-opacity ${
                            active ? 'opacity-100 text-[var(--editorial-primary)]' : 'opacity-30'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--editorial-muted)]">
        <span className="font-tabular">↑↓ navegar · Enter abrir · Esc cerrar</span>
        <button
          type="button"
          onClick={() =>
            closeAndRun(
              () => navigate(query.trim() ? `/buscar?q=${encodeURIComponent(query.trim())}` : '/buscar'),
              true
            )
          }
          className="font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
        >
          Ir al buscador avanzado →
        </button>
      </div>
    </div>
  );

  if (motionDisabled) {
    if (!commandPaletteOpen) return null;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Explorador rápido de la revista"
        onClick={(e) => {
          if (e.target === e.currentTarget) setCommandPaletteOpen(false);
        }}
        className="print-hidden fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/68"
      >
        {paletteMarkup}
      </div>
    );
  }

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Explorador rápido de la revista"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14, ease: EDITORIAL_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCommandPaletteOpen(false);
          }}
          className="print-hidden fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/68 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            className="w-full max-w-2xl"
          >
            {paletteMarkup}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
