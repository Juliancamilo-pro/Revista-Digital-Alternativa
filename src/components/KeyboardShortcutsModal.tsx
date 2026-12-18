import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE, useEditorialMotionDisabled } from './ui/EditorialMotion';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: Array<{
  title: string;
  items: Array<{ keys: string[]; label: string }>;
}> = [
  {
    title: 'Navegación rápida',
    items: [
      { keys: ['⌘', 'K'], label: 'Abrir explorador rápido (artículos, secciones y acciones)' },
      { keys: ['/'], label: 'Ir al buscador del archivo' },
      { keys: ['?'], label: 'Mostrar u ocultar esta guía de atajos' },
      { keys: ['Esc'], label: 'Cerrar ventana, menú o modo lectura' },
    ],
  },
  {
    title: 'Dentro del explorador rápido',
    items: [
      { keys: ['↑', '↓'], label: 'Moverse entre resultados' },
      { keys: ['Enter'], label: 'Abrir el elemento seleccionado' },
    ],
  },
  {
    title: 'Lectura cómoda',
    items: [
      { keys: ['R'], label: 'Activar o salir del modo lectura en un artículo' },
      { keys: ['P'], label: 'Imprimir o guardar el artículo en PDF limpio' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  open,
  onClose,
}) => {
  const motionDisabled = useEditorialMotionDisabled();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={motionDisabled ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={motionDisabled ? undefined : { opacity: 0 }}
          transition={{ duration: 0.15, ease: EDITORIAL_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label="Atajos de teclado"
          onClick={onClose}
          className="print-hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={motionDisabled ? false : { opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={motionDisabled ? undefined : { opacity: 0, y: 6, scale: 0.985 }}
            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[var(--editorial-border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
                <h2 className="font-editorial text-base font-semibold tracking-tight">
                  Atajos de teclado
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar atajos de teclado"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {SHORTCUT_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2.5">
                  <h3 className="font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--editorial-muted)]">
                    {group.title}
                  </h3>
                  <ul className="divide-y divide-[var(--editorial-border)]">
                    {group.items.map((item) => (
                      <li
                        key={item.label}
                        className="py-2.5 flex items-center justify-between gap-4 text-[13px]"
                      >
                        <span className="text-[var(--editorial-ink)]/90 font-editorial leading-snug">
                          {item.label}
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0">
                          {item.keys.map((k) => (
                            <kbd
                              key={k}
                              className="min-w-[24px] h-6 px-1.5 inline-flex items-center justify-center rounded-md border border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)] font-tabular text-[11px] font-medium text-[var(--editorial-ink)]"
                            >
                              {k}
                            </kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="px-6 py-3 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex items-center justify-between text-[11.5px] text-[var(--editorial-muted)]">
              <span>También puedes usar Ctrl en Windows o Linux</span>
              <button
                type="button"
                onClick={onClose}
                className="font-display font-semibold text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
              >
                Listo
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
