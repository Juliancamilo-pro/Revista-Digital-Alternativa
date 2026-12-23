import React, { Suspense, lazy, useEffect, useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AuthModal } from './components/AuthModal';
import { CommandPalette } from './components/CommandPalette';
import { DailyBriefingModal } from './components/DailyBriefingModal';
import { EditorialPageSkeleton } from './components/EditorialSkeletons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { MiniAudioPlayer } from './components/MiniAudioPlayer';
import { MobileBottomBar } from './components/MobileBottomBar';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { RedPencilCorrectionCue, RedPencilStrike } from './components/editorial/OtherVersionBlock';
import { ThemeGreetingBanner } from './components/themes/ThemeGreetingBanner';
import { ThemeParticleCanvas } from './components/themes/ThemeParticleCanvas';
import { ThemePreviewFloatingBar } from './components/themes/ThemePreviewFloatingBar';
import { AuthProvider } from './context/AuthContext';
import { DataSaverProvider, useDataSaver } from './context/DataSaverContext';
import { MediaPlayerProvider, useMediaPlayer } from './context/MediaPlayerContext';
import { SiteProvider, useSite } from './context/SiteContext';
import { ThemeProvider } from './context/ThemeContext';
import { usePWAUpdate } from './hooks/usePWAUpdate';

const HomePage = lazy(() => import('./components/HomePage').then((m) => ({ default: m.HomePage })));
const ArticleView = lazy(() => import('./components/ArticleView').then((m) => ({ default: m.ArticleView })));
const SearchPage = lazy(() => import('./components/SearchPage').then((m) => ({ default: m.SearchPage })));
const CollaboratorsPage = lazy(() =>
  import('./components/CollaboratorsPage').then((m) => ({ default: m.CollaboratorsPage }))
);
const JoinCollaboratorPage = lazy(() =>
  import('./components/JoinCollaboratorPage').then((m) => ({ default: m.JoinCollaboratorPage }))
);
const CollaboratorPanel = lazy(() =>
  import('./components/CollaboratorPanel').then((m) => ({ default: m.CollaboratorPanel }))
);
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const TolimaHeritagePage = lazy(() =>
  import('./components/TolimaHeritagePage').then((m) => ({ default: m.TolimaHeritagePage }))
);
const ExpedientesPage = lazy(() =>
  import('./components/ExpedientesPage').then((m) => ({ default: m.ExpedientesPage }))
);
const WeeklyEditionsPage = lazy(() =>
  import('./components/WeeklyEditionsPage').then((m) => ({ default: m.WeeklyEditionsPage }))
);
const AILaboratoryPage = lazy(() =>
  import('./components/AILaboratoryPage').then((m) => ({ default: m.AILaboratoryPage }))
);
const AboutPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.AboutPage })));
const BookmarksPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.BookmarksPage })));
const CollaboratorProfilePage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.CollaboratorProfilePage }))
);
const ContactRectificationPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.ContactRectificationPage }))
);
const FeedXmlPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.FeedXmlPage })));
const HowWeWorkPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.HowWeWorkPage })));
const LegalPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.LegalPage })));
const SupportPage = lazy(() =>
  import('./components/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const SecureTipDropboxPage = lazy(() =>
  import('./components/SecureTipDropboxPage').then((m) => ({ default: m.SecureTipDropboxPage }))
);
const ChatFloatingWidget = lazy(() =>
  import('./components/chat/ChatFloatingWidget').then((m) => ({ default: m.ChatFloatingWidget }))
);

const EditorialNotFoundView: React.FC = () => {
  const { navigate, publishedPosts, categories } = useSite();
  const recentPosts = publishedPosts.slice(0, 3);
  const topCategories = categories.filter((c) => !c.parentId).slice(0, 5);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-12 animate-fade-up">
      <section className="text-center space-y-6 max-w-3xl mx-auto">
        <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[var(--editorial-primary)]">
          Archivo de la edición · Error 404
        </p>

        {/* Sello exclusivo de corrección de editor con lápiz rojo (solo aquí y en el bloque "La otra versión") */}
        <div className="border-y border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] px-5 sm:px-8 py-6 sm:py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-center text-left md:divide-x md:divide-[var(--editorial-border)]">
            <div className="space-y-1.5">
              <p className="font-display text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-muted)]">
                Ruta solicitada
              </p>
              <p className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-tight">
                <RedPencilStrike variant="singleline">Esta página está aquí</RedPencilStrike>
              </p>
            </div>
            <div className="md:pl-8 space-y-2">
              <RedPencilCorrectionCue label="Nota de redacción · 404" />
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-tight text-[var(--editorial-ink)]">
                No aparece en el archivo actual
              </h1>
            </div>
          </div>
        </div>

        <p className="font-editorial text-base sm:text-lg text-[var(--editorial-muted)] leading-relaxed max-w-2xl mx-auto">
          La dirección que buscas no corresponde a ninguna sección o entrega publicada en esta edición. Puedes volver a portada o consultar el archivo desde el buscador.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-2.5 rounded-sm bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Volver a portada
          </button>
          <button
            type="button"
            onClick={() => navigate('/buscar')}
            className="px-6 py-2.5 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] text-[var(--editorial-ink)] font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Ir al buscador
          </button>
        </div>
        {topCategories.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
            {topCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/categoria/${cat.slug}`)}
                className="hover:text-[var(--editorial-primary)] transition-colors cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {recentPosts.length > 0 && (
        <section aria-label="Últimas entregas de la edición" className="editorial-double-rule pt-8 space-y-4">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-widest text-[var(--editorial-primary)] text-center sm:text-left">
            Últimas entregas publicadas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentPosts.map((post) => (
              <a
                key={post.id}
                href={`/articulo/${post.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/articulo/${post.slug}`);
                }}
                className="rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2 hover:border-[var(--editorial-primary)] hover:-translate-y-0.5 transition-all block"
              >
                <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                  {post.categoryName} · {post.readTimeMinutes || 4} min
                </p>
                <h3 className="font-display text-lg font-extrabold leading-snug text-[var(--editorial-ink)] line-clamp-2">
                  {post.title}
                </h3>
                {post.subtitle && (
                  <p className="font-editorial text-xs text-[var(--editorial-muted)] line-clamp-2">
                    {post.subtitle}
                  </p>
                )}
              </a>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};

const EditorialRouter: React.FC = () => {
  const { currentPath, navigate } = useSite();
  const { autoNotice, dismissAutoNotice, isDataSaverActive } = useDataSaver();
  const { currentTrack } = useMediaPlayer();
  const { needsRefresh, applyUpdate, dismissUpdate } = usePWAUpdate();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onOpenEvent = () => setShortcutsOpen(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === '/') {
        e.preventDefault();
        navigate('/buscar');
      }
    };
    window.addEventListener('rda:open-shortcuts', onOpenEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('rda:open-shortcuts', onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [navigate]);

  const pathname = currentPath.split('?')[0].replace(/\/+$/, '') || '/';
  const segments = pathname.split('/').filter(Boolean);

  let view: React.ReactNode = <EditorialNotFoundView />;

  if (pathname === '/' || segments.length === 0) {
    view = <HomePage />;
  } else if (segments[0] === 'articulo' && segments[1]) {
    view = <ArticleView slug={decodeURIComponent(segments[1])} />;
  } else if (segments[0] === 'categoria') {
    view = <SearchPage initialCategorySlug={segments[1] ? decodeURIComponent(segments[1]) : undefined} />;
  } else if (segments[0] === 'etiqueta') {
    view = <SearchPage initialTag={segments[1] ? decodeURIComponent(segments[1]) : undefined} />;
  } else if (segments[0] === 'serie') {
    view = <SearchPage initialSeriesSlug={segments[1] ? decodeURIComponent(segments[1]) : undefined} />;
  } else if (segments[0] === 'buscar') {
    view = <SearchPage />;
  } else if (segments[0] === 'expedientes') {
    view = <ExpedientesPage />;
  } else if (segments[0] === 'expediente' && segments[1]) {
    view = <ExpedientesPage slug={decodeURIComponent(segments[1])} />;
  } else if (segments[0] === 'ediciones') {
    view = <WeeklyEditionsPage />;
  } else if (segments[0] === 'edicion' && segments[1]) {
    view = <WeeklyEditionsPage slug={decodeURIComponent(segments[1])} />;
  } else if (segments[0] === 'laboratorio') {
    view = <AILaboratoryPage />;
  } else if (segments[0] === 'tolima') {
    view = <TolimaHeritagePage />;
  } else if (segments[0] === 'apoyar') {
    view = <SupportPage />;
  } else if (segments[0] === 'buzon-seguro') {
    view = <SecureTipDropboxPage />;
  } else if (segments[0] === 'colaboradores') {
    view = <CollaboratorsPage />;
  } else if (segments[0] === 'unete') {
    view = <JoinCollaboratorPage />;
  } else if (segments[0] === 'colaborador' && segments[1]) {
    view = <CollaboratorProfilePage uid={decodeURIComponent(segments[1])} />;
  } else if (segments[0] === 'colaborador-panel') {
    view = <CollaboratorPanel />;
  } else if (segments[0] === 'admin') {
    view = <AdminPanel />;
  } else if (segments[0] === 'favoritos') {
    view = <BookmarksPage />;
  } else if (segments[0] === 'quienes-somos') {
    view = <AboutPage />;
  } else if (segments[0] === 'como-trabajamos') {
    view = <HowWeWorkPage />;
  } else if (segments[0] === 'contacto') {
    view = <ContactRectificationPage />;
  } else if (segments[0] === 'terminos') {
    view = <LegalPage kind="terms" />;
  } else if (segments[0] === 'privacidad') {
    view = <LegalPage kind="privacy" />;
  } else if (segments[0] === 'rss.xml') {
    view = <FeedXmlPage kind="rss" />;
  } else if (segments[0] === 'sitemap.xml') {
    view = <FeedXmlPage kind="sitemap" />;
  }

  return (
    <div className={`min-h-screen flex flex-col bg-[var(--editorial-paper)] text-[var(--editorial-ink)] transition-colors duration-300 ${currentTrack ? 'pb-36 md:pb-20' : 'pb-16 md:pb-0'}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--editorial-primary)] focus:text-white focus:font-display focus:text-xs focus:font-bold focus:uppercase"
      >
        Saltar al contenido principal
      </a>
      <ThemeParticleCanvas />
      <Header />
      <ThemeGreetingBanner />
      <div id="main-content" tabIndex={-1} className="flex-1 focus:outline-none relative z-10">
        <Suspense fallback={<EditorialPageSkeleton />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={isDataSaverActive ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isDataSaverActive ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {view}
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </div>
      <Footer />
      <MiniAudioPlayer />
      <MobileBottomBar />
      <AuthModal />
      <CommandPalette />
      <DailyBriefingModal />
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ScrollToTopButton />
      <OfflineIndicator />
      <ThemePreviewFloatingBar />
      <Suspense fallback={null}>
        <ChatFloatingWidget />
      </Suspense>

      {needsRefresh && (
        <div
          role="status"
          aria-live="polite"
          className={`print-hidden fixed ${currentTrack ? 'bottom-24' : 'bottom-4'} left-4 z-50 max-w-sm rounded-xl border border-white/15 bg-[#111113] text-white px-4 py-3.5 shadow-2xl space-y-2.5 text-xs`}
        >
          <p className="font-display text-[13px] font-semibold text-white">
            Hay una nueva edición disponible
          </p>
          <p className="text-neutral-300 leading-relaxed">
            Actualiza para cargar las mejoras más recientes de la revista.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => applyUpdate()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display font-semibold cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-neutral-300 hover:text-white font-display font-semibold cursor-pointer transition-colors"
            >
              Después
            </button>
          </div>
        </div>
      )}

      {autoNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`print-hidden fixed ${currentTrack ? 'bottom-20' : 'bottom-4'} right-4 z-50 max-w-sm rounded-md border border-amber-500/40 bg-[#111112] text-white px-4 py-3 shadow-xl flex items-start gap-3 text-xs`}
        >
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{autoNotice}</p>
          <button
            type="button"
            onClick={dismissAutoNotice}
            aria-label="Cerrar aviso de ahorro de datos"
            className="text-neutral-400 hover:text-white cursor-pointer p-0.5"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <DataSaverProvider>
          <AuthProvider>
            <SiteProvider>
              <ThemeProvider>
                <MediaPlayerProvider>
                  <EditorialRouter />
                </MediaPlayerProvider>
              </ThemeProvider>
            </SiteProvider>
          </AuthProvider>
        </DataSaverProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
