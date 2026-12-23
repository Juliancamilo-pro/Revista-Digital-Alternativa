import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  ChevronDown,
  Gauge,
  HeartHandshake,
  History,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Search,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { collection, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useDataSaver } from '../context/DataSaverContext';
import { FontSizeScale, PaperTheme, useSite } from '../context/SiteContext';
import { db } from '../lib/firebase';
import { BrandMark } from './BrandMark';
import { EDITORIAL_CONTAINER_CLASS } from './ui/EditorialPrimitives';
import { EDITORIAL_EASE, useEditorialMotionDisabled } from './ui/EditorialMotion';
import { ChatRoom, DataSaverMode } from '../types/editorial';
import { PWAInstallButton } from './PWAInstallButton';
import { TricolorHairline } from './TolimaAccents';
import { ThemeGarland } from './themes/ThemeGarland';
import { ThemeLogoAccent } from './themes/ThemeOrnaments';

export const Header: React.FC = () => {
  const {
    siteConfig,
    categories,
    paperTheme,
    setPaperTheme,
    fontSize,
    setFontSize,
    readingMode,
    navigate,
    currentPath,
    setAuthModalOpen,
    setCommandPaletteOpen,
    setBriefingModalOpen,
  } = useSite();
  const { firebaseUser, userAccount, isAdmin, isCollaborator, isActiveCollaborator, logout } = useAuth();
  const { mode: dataSaverMode, setMode: setDataSaverMode, isDataSaverActive, connectionLabel } = useDataSaver();
  const motionDisabled = useEditorialMotionDisabled();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const sectionsRef = useRef<HTMLDivElement | null>(null);
  const prefsRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || (!isAdmin && !isActiveCollaborator)) {
      setUnreadChatCount(0);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'chat_rooms'),
      (snap) => {
        const count = snap.docs.reduce((sum, d) => {
          const room = d.data() as ChatRoom;
          if ((room.mutedBy || []).includes(uid)) return sum;
          return sum + (room.unreadBy?.[uid] || 0);
        }, 0);
        setUnreadChatCount(count);
      },
      () => undefined
    );
    return () => unsub();
  }, [firebaseUser?.uid, isAdmin, isActiveCollaborator]);

  const formattedTodayEs = useMemo(() => {
    try {
      const formatted = new Intl.DateTimeFormat('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Bogota',
      }).format(new Date());
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch {
      return 'Edición Colombia';
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 88;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!sectionsOpen && !prefsOpen && !accountOpen && !mobileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (sectionsRef.current && !sectionsRef.current.contains(e.target as Node)) {
        setSectionsOpen(false);
      }
      if (prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setPrefsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSectionsOpen(false);
        setPrefsOpen(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sectionsOpen, prefsOpen, accountOpen, mobileMenuOpen]);

  if (readingMode) return null;

  const ribbonCategories = categories.filter((c) => !c.parentId).slice(0, 5);
  const compactCategories = categories.filter((c) => !c.parentId).slice(0, 4);

  const editionBadge = siteConfig.uiTexts?.headerEditionBadge || 'Edición del día';
  const editionNumber = siteConfig.uiTexts?.headerEditionNumber || 'N.º 042';
  const joinCtaLabel = siteConfig.uiTexts?.headerJoinCta || 'Colaborar';

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    setSectionsOpen(false);
    setPrefsOpen(false);
    setAccountOpen(false);
    navigate(path);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    setMobileMenuOpen(false);
    navigate(clean ? `/buscar?q=${encodeURIComponent(clean)}` : '/buscar');
  };

  const saverOptions: Array<{ value: DataSaverMode; label: string }> = [
    { value: 'auto', label: 'Auto' },
    { value: 'on', label: 'Activo' },
    { value: 'off', label: 'Normal' },
  ];

  const paperOptions: Array<{ value: PaperTheme; label: string; swatch: string }> = [
    { value: 'paper', label: 'Papel', swatch: 'bg-[#F7F4ED] border-neutral-400' },
    { value: 'sepia', label: 'Sepia', swatch: 'bg-[#EFE5D1] border-amber-700/60' },
    { value: 'dark', label: 'Noche', swatch: 'bg-[#0B0B0C] border-neutral-500' },
  ];

  const isSecondaryEditorialRoute =
    sectionsOpen ||
    currentPath === '/como-trabajamos' ||
    currentPath === '/quienes-somos' ||
    currentPath === '/contacto';

  const accountLabel = isAdmin
    ? 'Dirección'
    : isCollaborator
    ? 'Redacción'
    : (userAccount?.displayName || firebaseUser?.email || 'Cuenta').split(' ')[0];

  const roleBadgeLabel = isAdmin
    ? 'Administrador editorial'
    : isCollaborator
    ? 'Colaborador verificado'
    : 'Lector registrado';

  const renderPreferencesControl = () => (
    <div className="relative flex items-center" ref={prefsRef}>
      <button
        type="button"
        onClick={() => setPrefsOpen((v) => !v)}
        aria-expanded={prefsOpen}
        aria-label="Preferencias de lectura, papel y ahorro de datos"
        title="Preferencias de lectura, papel y red"
        className={`inline-flex items-center justify-center gap-1.5 min-w-[36px] h-9 px-2.5 rounded-lg text-[12px] font-display font-semibold tracking-[0.03em] whitespace-nowrap cursor-pointer transition-colors ${
          prefsOpen || isDataSaverActive || paperTheme === 'sepia'
            ? 'bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
            : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)]'
        }`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden xl:inline">Lectura</span>
      </button>

      <AnimatePresence>
        {prefsOpen && (
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={motionDisabled ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.14, ease: EDITORIAL_EASE }}
            className="absolute right-0 top-full mt-2 w-80 rounded-md editorial-double-rule bg-[var(--editorial-surface)] border border-[var(--editorial-border-strong)] shadow-2xl p-4 z-50 space-y-4"
          >
            {/* Papel / Sepia / Noche */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-ink)]">
                  Superficie de lectura
                </span>
                <span className="text-[10px] font-tabular uppercase text-[var(--editorial-muted)]">
                  {paperTheme === 'paper' ? 'Papel' : paperTheme === 'sepia' ? 'Sepia' : 'Noche'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {paperOptions.map((opt) => {
                  const active = paperTheme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPaperTheme(opt.value)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-sm border text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/12 text-[var(--editorial-primary)]'
                          : 'border-[var(--editorial-border)] text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)]'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-xs border shrink-0 ${opt.swatch}`} aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tamaño de letra */}
            <div className="space-y-2 pt-3 border-t border-[var(--editorial-border)]">
              <span className="block font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-ink)]">
                Tipografía de artículos
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['sm', 'md', 'lg', 'xl'] as FontSizeScale[]).map((scale, idx) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => setFontSize(scale)}
                    className={`py-1.5 rounded-sm border font-display text-xs font-bold cursor-pointer transition-colors ${
                      fontSize === scale
                        ? 'border-[var(--editorial-ink)] bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                        : 'border-[var(--editorial-border)] text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                    }`}
                  >
                    {['A-', 'A', 'A+', 'A++'][idx]}
                  </button>
                ))}
              </div>
            </div>

            {/* Ahorro de datos */}
            <div className="space-y-2 pt-3 border-t border-[var(--editorial-border)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-ink)]">
                  <Gauge className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Ahorro de datos</span>
                </span>
                <span className="text-[10px] font-tabular text-[var(--editorial-muted)]">
                  {isDataSaverActive ? 'Activo' : 'Normal'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {saverOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDataSaverMode(opt.value)}
                    className={`py-1.5 px-2 rounded-sm border text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      dataSaverMode === opt.value
                        ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)] text-white'
                        : 'border-[var(--editorial-border)] text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[var(--editorial-muted)] leading-snug">
                Conexión: {connectionLabel}
              </p>
            </div>

            {/* App instalable */}
            <div className="pt-3 border-t border-[var(--editorial-border)] flex items-center justify-between gap-2">
              <span className="text-[11px] font-editorial text-[var(--editorial-muted)]">
                Lectura sin conexión
              </span>
              <PWAInstallButton compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderAccountControl = () =>
    firebaseUser ? (
      <div className="hidden sm:block relative" ref={accountRef}>
        <button
          type="button"
          onClick={() => setAccountOpen((v) => !v)}
          aria-expanded={accountOpen}
          aria-label="Menú de cuenta editorial"
          className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg text-[12.5px] font-display font-semibold tracking-[0.02em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            isAdmin
              ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] hover:opacity-88'
              : isCollaborator
              ? 'bg-[var(--editorial-primary)] text-white hover:bg-[var(--editorial-accent)]'
              : 'border border-[var(--editorial-border-strong)] bg-transparent text-[var(--editorial-ink)] hover:border-[var(--editorial-ink)]'
          }`}
        >
          {isAdmin ? (
            <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : isCollaborator ? (
            <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="max-w-[92px] truncate">{accountLabel}</span>
          {unreadChatCount > 0 && (
            <span
              title={`${unreadChatCount} mensajes sin leer en redacción`}
              className={`font-tabular px-1.5 py-0.5 rounded-xs text-[10px] leading-none ${
                isCollaborator && !isAdmin
                  ? 'bg-white text-[var(--editorial-primary)]'
                  : 'bg-[var(--editorial-primary)] text-white'
              }`}
            >
              {unreadChatCount}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${accountOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {accountOpen && (
            <motion.div
              initial={motionDisabled ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={motionDisabled ? undefined : { opacity: 0, y: 4 }}
              transition={{ duration: 0.14, ease: EDITORIAL_EASE }}
              className="absolute right-0 top-full mt-2 w-64 rounded-md editorial-double-rule bg-[var(--editorial-surface)] border border-[var(--editorial-border-strong)] shadow-2xl p-2 z-50"
            >
              <div className="px-2.5 py-2 border-b border-[var(--editorial-border)]">
                <p className="font-display text-sm font-extrabold text-[var(--editorial-ink)] truncate">
                  {userAccount?.displayName || firebaseUser.email}
                </p>
                <p className="text-[11px] text-[var(--editorial-muted)] truncate">
                  {roleBadgeLabel}
                </p>
              </div>

              <div className="py-1.5 space-y-0.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('/admin')}
                    className="w-full px-2.5 py-2 rounded-sm text-left text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] hover:text-[var(--editorial-primary)] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                      <span>Sala de dirección</span>
                    </span>
                    {unreadChatCount > 0 && (
                      <span className="font-tabular px-1.5 py-0.5 rounded-xs bg-[var(--editorial-primary)] text-white text-[10px]">
                        {unreadChatCount}
                      </span>
                    )}
                  </button>
                )}
                {isCollaborator && (
                  <button
                    type="button"
                    onClick={() => handleNav('/colaborador-panel')}
                    className="w-full px-2.5 py-2 rounded-sm text-left text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] hover:text-[var(--editorial-primary)] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                      <span>Mesa de redacción</span>
                    </span>
                    {!isAdmin && unreadChatCount > 0 && (
                      <span className="font-tabular px-1.5 py-0.5 rounded-xs bg-[var(--editorial-primary)] text-white text-[10px]">
                        {unreadChatCount}
                      </span>
                    )}
                  </button>
                )}
                {(isAdmin || isActiveCollaborator) && (
                  <button
                    type="button"
                    onClick={() => handleNav('/laboratorio')}
                    className="w-full px-2.5 py-2 rounded-sm text-left text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:bg-[var(--editorial-surface-subtle)] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>Laboratorio IA</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNav('/favoritos')}
                  className="w-full px-2.5 py-2 rounded-sm text-left text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] hover:text-[var(--editorial-primary)] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[var(--editorial-muted)]" aria-hidden="true" />
                  <span>Biblioteca, historial y citas</span>
                </button>
              </div>

              <div className="pt-1.5 border-t border-[var(--editorial-border)]">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    logout();
                  }}
                  className="w-full px-2.5 py-2 rounded-sm text-left text-xs font-display font-bold uppercase tracking-wider text-red-700 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    ) : (
      <div className="hidden sm:flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleNav('/favoritos')}
          aria-label="Biblioteca, historial y citas"
          title="Biblioteca, historial y citas"
          className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
        >
          <History className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[var(--editorial-ink)] hover:bg-[var(--editorial-primary)] text-[var(--editorial-paper)] hover:text-white text-[12.5px] font-display font-semibold tracking-[0.03em] whitespace-nowrap shrink-0 transition-colors cursor-pointer active:scale-[0.98]"
        >
          Ingresar
        </button>
      </div>
    );

  const renderSectionsMenu = () => (
    <div className="relative shrink-0" ref={sectionsRef}>
      <button
        type="button"
        onClick={() => setSectionsOpen((s) => !s)}
        aria-expanded={sectionsOpen}
        className={`relative inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-2.5 cursor-pointer transition-colors ${
          isSecondaryEditorialRoute
            ? 'text-[var(--editorial-primary)]'
            : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
        }`}
      >
        <span>Más</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${sectionsOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
        {isSecondaryEditorialRoute && (
          <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
        )}
      </button>

      <AnimatePresence>
        {sectionsOpen && (
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={motionDisabled ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.14, ease: EDITORIAL_EASE }}
            className="absolute right-0 lg:left-0 top-full mt-2 w-[500px] rounded-md editorial-double-rule bg-[var(--editorial-surface)] border border-[var(--editorial-border-strong)] shadow-2xl p-4 grid grid-cols-12 gap-4 z-50"
          >
            <div className="col-span-7 space-y-1 border-r border-[var(--editorial-border)] pr-3">
              <p className="px-2 pb-1.5 text-[10px] font-display font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
                Todas las secciones
              </p>
              <div className="grid grid-cols-1 gap-0.5 max-h-72 overflow-y-auto">
                {categories.map((cat) => (
                  <a
                    key={cat.id}
                    href={`/categoria/${cat.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(`/categoria/${cat.slug}`);
                    }}
                    className={`px-2.5 py-2 rounded-sm text-sm font-display font-semibold tracking-wide flex items-center justify-between transition-colors ${
                      currentPath === `/categoria/${cat.slug}`
                        ? 'bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)]'
                        : 'text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] hover:text-[var(--editorial-primary)]'
                    }`}
                  >
                    <span>{cat.parentId ? `↳ ${cat.name}` : cat.name}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="px-2 pb-1.5 text-[10px] font-display font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Redacción y comunidad
                </p>
                <a
                  href="/expedientes"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/expedientes');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                >
                  Expedientes abiertos
                </a>
                <a
                  href="/ediciones"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/ediciones');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                >
                  Portada de la semana
                </a>
                {(isAdmin || isActiveCollaborator) && (
                  <a
                    href="/laboratorio"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/laboratorio');
                    }}
                    className="px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                  >
                    Laboratorio IA
                  </a>
                )}
                <a
                  href="/colaboradores"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/colaboradores');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] flex items-center gap-2 transition-colors"
                >
                  <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Colaboradores</span>
                </a>
                <a
                  href="/tolima"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/tolima');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-semibold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                >
                  Flandes y Tolima · Voces
                </a>
                <a
                  href="/como-trabajamos"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/como-trabajamos');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-semibold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                >
                  Cómo trabajamos
                </a>
                <a
                  href="/quienes-somos"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/quienes-somos');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-semibold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] block transition-colors"
                >
                  Quiénes somos
                </a>
                <a
                  href="/buzon-seguro"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/buzon-seguro');
                  }}
                  className="px-2.5 py-2 rounded-sm text-xs font-display font-semibold uppercase tracking-wider text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] flex items-center gap-2 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Buzón seguro</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => handleNav('/unete')}
                className="w-full px-3 py-2.5 rounded-sm bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white text-[11px] font-display font-bold uppercase tracking-wider flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>{joinCtaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <header className="print-hidden sticky top-0 z-40 border-b border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)]/96 text-[var(--editorial-ink)] backdrop-blur-md transition-all duration-200">
      <TricolorHairline />

      {/* MODO EXPANDIDO (al inicio de página): Masthead monumental en dos niveles con gran aire */}
      {!scrolled ? (
        <>
          {/* Nivel 1: Folio de edición (izq) + Marca monumental centrada (centro) + Botonera limpia (der) */}
          <div className={`${EDITORIAL_CONTAINER_CLASS} py-3 lg:py-4 flex items-center justify-between gap-4`}>
            {/* Izquierda: Fecha y Resumen del día en escritorio; Logo+Marca en móvil/tableta */}
            <div className="flex items-center gap-3 min-w-0 lg:flex-1">
              {/* Marca móvil/tableta */}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/');
                }}
                className="lg:hidden flex items-center gap-2.5 min-w-0 group"
              >
                <span className="relative inline-flex shrink-0">
                  <ThemeLogoAccent />
                  <BrandMark size={34} rounded="md" title={siteConfig.siteName} />
                </span>
                <span className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight leading-none text-[var(--editorial-ink)] truncate">
                  {siteConfig.siteName}
                </span>
              </a>

              {/* Folio de prensa y Resumen en 2 min (solo escritorio) */}
              <div className="hidden lg:flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em] text-[var(--editorial-muted)]">
                  <span className="text-[var(--editorial-primary)]">{editionBadge}</span>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="font-tabular text-[var(--editorial-ink)]">{editionNumber}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[var(--editorial-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-editorial truncate">
                    <Calendar className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    <span className="truncate">{formattedTodayEs}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setBriefingModalOpen(true)}
                  className="self-start mt-0.5 inline-flex items-center gap-1.5 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-primary)] hover:underline cursor-pointer"
                >
                  <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Resumen del día en 2 min</span>
                </button>
              </div>
            </div>

            {/* Centro: Masthead tipográfico monumental (escritorio) */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="hidden lg:flex flex-col items-center text-center group shrink-0 px-2"
            >
              <span className="flex items-center gap-3.5">
                <span className="relative inline-flex shrink-0">
                  <ThemeLogoAccent />
                  <BrandMark
                    size={42}
                    rounded="md"
                    title={siteConfig.siteName}
                    className="shadow-xs transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </span>
                <span className="font-display text-[2rem] xl:text-[2.35rem] font-extrabold uppercase tracking-[-0.015em] leading-none text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors whitespace-nowrap">
                  {siteConfig.siteName}
                </span>
              </span>
              <span className="mt-1.5 text-[11px] font-display font-medium tracking-[0.14em] uppercase leading-snug text-[var(--editorial-muted)] max-w-[34rem] xl:max-w-[44rem] text-balance">
                {siteConfig.tagline || 'Periodismo independiente desde Flandes, Tolima, para Colombia'}
              </span>
            </a>

            {/* Derecha: Botonera minimalista y aireada */}
            <div className="flex items-center justify-end gap-1.5 lg:flex-1 shrink-0">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Abrir explorador rápido (Ctrl+K)"
                title="Explorador rápido de artículos, autores y secciones (Ctrl+K)"
                className="inline-flex items-center justify-center gap-2 min-w-[36px] h-9 px-2.5 xl:px-3 rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline font-display text-[12px] font-semibold tracking-[0.03em]">
                  Buscar
                </span>
                <kbd className="hidden md:inline-flex items-center font-tabular text-[10px] font-medium text-[var(--editorial-muted)] border border-[var(--editorial-border)] rounded px-1.5 py-0.5 leading-none">
                  ⌘K
                </kbd>
              </button>

              {renderPreferencesControl()}

              <button
                type="button"
                onClick={() => handleNav('/apoyar')}
                className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[var(--editorial-primary)] hover:bg-[var(--editorial-primary)]/8 text-[12.5px] font-display font-semibold tracking-[0.03em] whitespace-nowrap cursor-pointer transition-colors"
              >
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Apoyar</span>
              </button>

              {renderAccountControl()}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden min-w-[40px] min-h-[38px] flex items-center justify-center rounded-sm border border-[var(--editorial-border)] text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Nivel 2: Cinta dedicada de secciones editoriales (solo escritorio, gran respiro horizontal) */}
          <div className="hidden lg:block border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)]/75">
            <div className={`${EDITORIAL_CONTAINER_CLASS} flex items-center justify-between gap-6`}>
              <nav
                aria-label="Secciones principales"
                className="flex items-center gap-6 xl:gap-8 text-[13px] font-display font-bold uppercase tracking-[0.08em] min-w-0"
              >
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/');
                  }}
                  className={`relative whitespace-nowrap shrink-0 py-2.5 transition-colors ${
                    currentPath === '/'
                      ? 'text-[var(--editorial-primary)]'
                      : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                  }`}
                >
                  <span>Portada</span>
                  {currentPath === '/' &&
                    (motionDisabled ? (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
                    ) : (
                      <motion.span
                        layoutId="header-nav-underline"
                        transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]"
                      />
                    ))}
                </a>

                {ribbonCategories.map((cat) => {
                  const target = `/categoria/${cat.slug}`;
                  const active = currentPath === target;
                  return (
                    <a
                      key={cat.id}
                      href={target}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(target);
                      }}
                      className={`relative whitespace-nowrap shrink-0 py-2.5 transition-colors ${
                        active
                          ? 'text-[var(--editorial-primary)]'
                          : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {active &&
                        (motionDisabled ? (
                          <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
                        ) : (
                          <motion.span
                            layoutId="header-nav-underline"
                            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                            className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]"
                          />
                        ))}
                    </a>
                  );
                })}

                <a
                  href="/expedientes"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/expedientes');
                  }}
                  className={`relative whitespace-nowrap shrink-0 py-2.5 transition-colors ${
                    currentPath.startsWith('/expediente')
                      ? 'text-[var(--editorial-primary)]'
                      : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                  }`}
                >
                  <span>Expedientes</span>
                  {currentPath.startsWith('/expediente') &&
                    (motionDisabled ? (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
                    ) : (
                      <motion.span
                        layoutId="header-nav-underline"
                        transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]"
                      />
                    ))}
                </a>

                <a
                  href="/tolima"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/tolima');
                  }}
                  className={`relative whitespace-nowrap shrink-0 py-2.5 transition-colors ${
                    currentPath === '/tolima'
                      ? 'text-[var(--editorial-primary)]'
                      : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                  }`}
                >
                  <span>Tolima</span>
                  {currentPath === '/tolima' &&
                    (motionDisabled ? (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
                    ) : (
                      <motion.span
                        layoutId="header-nav-underline"
                        transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]"
                      />
                    ))}
                </a>

                <a
                  href="/ediciones"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/ediciones');
                  }}
                  className={`relative whitespace-nowrap shrink-0 py-2.5 transition-colors ${
                    currentPath.startsWith('/edicion')
                      ? 'text-[var(--editorial-primary)]'
                      : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                  }`}
                >
                  <span>Ediciones</span>
                  {currentPath.startsWith('/edicion') &&
                    (motionDisabled ? (
                      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]" />
                    ) : (
                      <motion.span
                        layoutId="header-nav-underline"
                        transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--editorial-primary)]"
                      />
                    ))}
                </a>

                {renderSectionsMenu()}
              </nav>

              <div className="flex items-center gap-4 shrink-0 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                <a
                  href="/buzon-seguro"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/buzon-seguro');
                  }}
                  className="text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] whitespace-nowrap transition-colors"
                >
                  Buzón seguro
                </a>
                <span aria-hidden="true" className="opacity-35">·</span>
                <a
                  href="/unete"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/unete');
                  }}
                  className="inline-flex items-center gap-1 text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] whitespace-nowrap transition-colors"
                >
                  <span>{joinCtaLabel}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* MODO COMPACTO AL HACER SCROLL: Una sola fila ultra-limpia */
        <div className={`${EDITORIAL_CONTAINER_CLASS} min-h-[54px] py-1 flex items-center justify-between gap-4`}>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="flex items-center gap-2.5 min-w-0 shrink-0 group"
          >
            <BrandMark size={30} rounded="md" title={siteConfig.siteName} />
            <span className="font-display text-base sm:text-lg font-extrabold uppercase tracking-tight leading-none text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors truncate whitespace-nowrap">
              {siteConfig.siteName}
            </span>
          </a>

          <nav
            aria-label="Navegación rápida"
            className="hidden lg:flex items-center gap-5 xl:gap-6 text-xs font-display font-bold uppercase tracking-wider"
          >
            {compactCategories.map((cat) => {
              const target = `/categoria/${cat.slug}`;
              const active = currentPath === target;
              return (
                <a
                  key={cat.id}
                  href={target}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(target);
                  }}
                  className={`whitespace-nowrap py-2 transition-colors ${
                    active ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
                  }`}
                >
                  {cat.name}
                </a>
              );
            })}
            <a
              href="/expedientes"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/expedientes');
              }}
              className={`whitespace-nowrap py-2 transition-colors ${
                currentPath.startsWith('/expediente') ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
              }`}
            >
              Expedientes
            </a>
            <a
              href="/tolima"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/tolima');
              }}
              className={`whitespace-nowrap py-2 transition-colors ${
                currentPath === '/tolima' ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
              }`}
            >
              Tolima
            </a>
            <a
              href="/ediciones"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/ediciones');
              }}
              className={`whitespace-nowrap py-2 transition-colors ${
                currentPath.startsWith('/edicion') ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-ink)]/85 hover:text-[var(--editorial-primary)]'
              }`}
            >
              Ediciones
            </a>
            {renderSectionsMenu()}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBriefingModalOpen(true)}
              aria-label="Abrir resumen del día en 2 minutos"
              title="Resumen del día en 2 min"
              className="hidden md:inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] text-[12px] font-display font-semibold tracking-[0.03em] cursor-pointer transition-colors"
            >
              <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Resumen</span>
            </button>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Abrir explorador rápido (Ctrl+K)"
              className="inline-flex items-center justify-center gap-1.5 min-w-[36px] h-9 px-2.5 rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <kbd className="hidden md:inline font-tabular text-[10px] font-medium border border-[var(--editorial-border)] rounded px-1.5 py-0.5 leading-none">
                ⌘K
              </kbd>
            </button>
            {renderPreferencesControl()}
            {renderAccountControl()}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-w-[40px] min-h-[38px] flex items-center justify-center rounded-sm border border-[var(--editorial-border)] text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      )}

      {/* Cajón móvil y tableta */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={motionDisabled ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            className="lg:hidden overflow-hidden border-t border-[var(--editorial-border)] bg-[var(--editorial-paper)]"
          >
            <div className={`${EDITORIAL_CONTAINER_CLASS} py-5 max-h-[82vh] overflow-y-auto space-y-5`}>
              <div className="flex items-center justify-between gap-2 text-[11px] font-display uppercase tracking-wider text-[var(--editorial-muted)] border-b border-[var(--editorial-border)] pb-2.5">
                <span className="truncate">{formattedTodayEs}</span>
                <span className="font-bold text-[var(--editorial-primary)] shrink-0">
                  {editionBadge} · {editionNumber}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setBriefingModalOpen(true);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-[#111112] text-white flex items-center justify-between gap-2 font-display text-xs font-extrabold uppercase tracking-[0.14em] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#FCA5A5]" aria-hidden="true" />
                  <span>Resumen del día en 2 minutos</span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#FCA5A5]" aria-hidden="true" />
              </button>

              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-[var(--editorial-surface)] border border-[var(--editorial-border)]">
                  <Search className="w-4 h-4 text-[var(--editorial-muted)] shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar notas, temas o autores..."
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-sm bg-[var(--editorial-primary)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
                >
                  Buscar
                </button>
              </form>

              <div className="space-y-2">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                  Secciones editoriales
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => (
                    <a
                      key={cat.id}
                      href={`/categoria/${cat.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(`/categoria/${cat.slug}`);
                      }}
                      className="min-h-[42px] flex items-center px-3.5 rounded-sm bg-[var(--editorial-surface)] border border-[var(--editorial-border)] font-display text-sm font-semibold uppercase tracking-wide hover:border-[var(--editorial-primary)] transition-colors"
                    >
                      <span className="truncate">{cat.name}</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Superficie de lectura en móvil */}
              <div className="rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3.5 space-y-2.5">
                <p className="font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  {paperTheme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  <span>Papel de lectura</span>
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {paperOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPaperTheme(opt.value)}
                      className={`min-h-[40px] px-2 rounded-sm text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors border ${
                        paperTheme === opt.value
                          ? 'bg-[var(--editorial-primary)] text-white border-[var(--editorial-primary)]'
                          : 'border-[var(--editorial-border)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleNav('/expedientes')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-primary)]/45 bg-[var(--editorial-primary)]/8 text-[var(--editorial-primary)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Expedientes</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/ediciones')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Ediciones</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/tolima')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Tolima · Voces</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/colaboradores')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Colaboradores</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/apoyar')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-primary)]/45 bg-[var(--editorial-primary)]/8 text-[var(--editorial-primary)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Apoyar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/buzon-seguro')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  <span>Buzón seguro</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--editorial-border)]">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => handleNav('/favoritos')}
                  className="min-h-[42px] px-4 py-2 rounded-sm border border-[var(--editorial-border)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  Biblioteca y citas
                </button>
                {firebaseUser ? (
                  <>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleNav('/admin')}
                        className="min-h-[42px] px-4 py-2 rounded-sm bg-[var(--editorial-ink)] text-[var(--editorial-paper)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Sala de dirección
                      </button>
                    )}
                    {isCollaborator && (
                      <button
                        type="button"
                        onClick={() => handleNav('/colaborador-panel')}
                        className="min-h-[42px] px-4 py-2 rounded-sm bg-[var(--editorial-primary)] text-white text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Mesa de redacción
                      </button>
                    )}
                    {(isAdmin || isActiveCollaborator) && (
                      <button
                        type="button"
                        onClick={() => handleNav('/laboratorio')}
                        className="min-h-[42px] px-4 py-2 rounded-sm border border-[var(--editorial-primary)]/45 text-[var(--editorial-primary)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Laboratorio IA
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-sm text-xs font-display font-bold uppercase tracking-wider text-red-600 cursor-pointer"
                    >
                      Salir
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-sm bg-[var(--editorial-primary)] text-white text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Ingresar / Crear cuenta
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <ThemeGarland />
    </header>
  );
};
