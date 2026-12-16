import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Newspaper,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSite } from '../context/SiteContext';
import { formatDateEs } from '../lib/utils';
import {
  EDITORIAL_EASE,
  EditorialAudioVisualizer,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';
import { EditorialButton } from './ui/EditorialPrimitives';

export const DailyBriefingModal: React.FC = () => {
  const {
    briefingModalOpen,
    setBriefingModalOpen,
    publishedPosts,
    siteConfig,
    navigate,
  } = useSite();
  const motionDisabled = useEditorialMotionDisabled();
  const [speaking, setSpeaking] = useState(false);

  const briefingPosts = useMemo(() => {
    const featured = publishedPosts.filter((p) => p.breaking || p.featured);
    const rest = publishedPosts.filter((p) => !featured.some((f) => f.id === p.id));
    return [...featured, ...rest].slice(0, 5);
  }, [publishedPosts]);

  const todayLabel = useMemo(() => {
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

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => {
    if (!briefingModalOpen) {
      stopSpeech();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeech();
        setBriefingModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [briefingModalOpen, setBriefingModalOpen]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    if (briefingPosts.length === 0) return;

    window.speechSynthesis.cancel();
    const lines = [
      `Resumen del día de ${siteConfig.siteName}, ${todayLabel}.`,
      ...briefingPosts.map((p, i) => {
        const excerpt = (p.summary30s || p.subtitle || '').trim();
        return `Tema ${i + 1}, en ${p.categoryName}: ${p.title}. ${excerpt}`;
      }),
    ];
    const utterance = new SpeechSynthesisUtterance(lines.join(' '));
    utterance.lang = 'es-CO';
    utterance.rate = 1.02;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <AnimatePresence>
      {briefingModalOpen && (
        <motion.div
          initial={motionDisabled ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={motionDisabled ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Resumen del día en 2 minutos"
          className="print-hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-8 sm:pt-12 overflow-y-auto"
          onClick={() => {
            stopSpeech();
            setBriefingModalOpen(false);
          }}
        >
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={motionDisabled ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-md editorial-double-rule-crimson border border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)] text-[var(--editorial-ink)] shadow-2xl overflow-hidden"
          >
            {/* Cabecera del boletín */}
            <div className="bg-[#111112] text-[#F4F1EA] px-5 py-5 sm:px-7 sm:py-6 flex items-start justify-between gap-4 border-b border-neutral-800 tolima-weave-bg">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-display font-bold uppercase tracking-[0.18em] text-[#FCA5A5]">
                  <span className="inline-flex items-center gap-1.5">
                    <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Síntesis de la edición</span>
                  </span>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>2 min</span>
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-none text-white">
                  Lo esencial de hoy
                </h2>
                <p className="inline-flex items-center gap-1.5 text-xs text-neutral-300 font-editorial">
                  <Calendar className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
                  <span>{todayLabel}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setBriefingModalOpen(false);
                }}
                aria-label="Cerrar resumen del día"
                className="w-9 h-9 rounded-sm border border-neutral-700 text-neutral-300 hover:text-white hover:border-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Barra de narración */}
            {canSpeak && briefingPosts.length > 0 && (
              <div className="px-5 py-3 sm:px-7 border-b border-[var(--editorial-border)] bg-[var(--editorial-surface)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  {speaking ? (
                    <EditorialAudioVisualizer playing bars={4} className="h-4 text-[var(--editorial-primary)]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
                    {speaking ? 'Narrando la síntesis del día...' : 'Escucha este resumen en voz alta'}
                  </span>
                </div>
                <EditorialButton
                  variant={speaking ? 'primary' : 'ink'}
                  size="sm"
                  onClick={handleToggleSpeech}
                >
                  {speaking ? (
                    <>
                      <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Escuchar resumen</span>
                    </>
                  )}
                </EditorialButton>
              </div>
            )}

            {/* Lista numerada de las 5 claves del día */}
            <div className="p-5 sm:p-7 max-h-[65vh] overflow-y-auto divide-y divide-[var(--editorial-border)]">
              {briefingPosts.length === 0 ? (
                <p className="py-8 text-center text-sm font-editorial text-[var(--editorial-muted)]">
                  Aún no hay publicaciones disponibles para sintetizar hoy.
                </p>
              ) : (
                briefingPosts.map((post, idx) => (
                  <article key={post.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4 group">
                    <span className="font-display text-3xl font-extrabold font-tabular text-[var(--editorial-primary)] leading-none pt-0.5 shrink-0 w-8">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-display font-bold uppercase tracking-[0.15em]">
                        <span className="text-[var(--editorial-primary)]">{post.categoryName}</span>
                        <span aria-hidden="true" className="text-[var(--editorial-muted)]/50">·</span>
                        <span className="text-[var(--editorial-muted)]">
                          {formatDateEs(post.publishedAt || post.createdAt)}
                        </span>
                        <span aria-hidden="true" className="text-[var(--editorial-muted)]/50">·</span>
                        <span className="font-tabular text-[var(--editorial-muted)]">
                          {post.readTimeMinutes || 4} min
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-extrabold leading-tight headline-balance text-[var(--editorial-ink)]">
                        <a
                          href={`/articulo/${post.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            stopSpeech();
                            setBriefingModalOpen(false);
                            navigate(`/articulo/${post.slug}`);
                          }}
                          className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
                        >
                          {post.title}
                        </a>
                      </h3>
                      {(post.summary30s || post.subtitle) && (
                        <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed line-clamp-3">
                          {post.summary30s || post.subtitle}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          setBriefingModalOpen(false);
                          navigate(`/articulo/${post.slug}`);
                        }}
                        className="inline-flex items-center gap-1 pt-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
                      >
                        <span>Leer entrega completa</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>

            {/* Pie del resumen */}
            <div className="px-5 py-3.5 sm:px-7 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-editorial text-[var(--editorial-muted)]">
                Curaduría directa de redacción · Sin algoritmos ocultos
              </span>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setBriefingModalOpen(false);
                  navigate('/buscar');
                }}
                className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
              >
                Explorar todo el archivo →
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
