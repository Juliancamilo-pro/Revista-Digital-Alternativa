import React, { useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useDataSaver } from '../../context/DataSaverContext';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function useEditorialMotionDisabled(): boolean {
  const { isDataSaverActive } = useDataSaver();
  const prefersReduced = useReducedMotion();
  return Boolean(isDataSaverActive || prefersReduced);
}

/**
 * Barra de progreso de lectura vinculada al scroll (solo compositor: scaleX).
 */
export const EditorialReadingBar: React.FC<{
  targetRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}> = ({ targetRef, className = '' }) => {
  const disabled = useEditorialMotionDisabled();
  const { scrollYProgress } = useScroll(
    targetRef ? { target: targetRef, offset: ['start start', 'end end'] } : undefined
  );
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (disabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className={`fixed top-0 left-0 right-0 h-[3px] z-50 origin-left bg-gradient-to-r from-[var(--editorial-primary)] via-[#FCD116] to-[var(--editorial-accent)] pointer-events-none will-change-transform ${className}`}
    />
  );
};

/**
 * Filete horizontal editorial que se traza suavemente al entrar en vista (solo scaleX).
 */
export const EditorialRuleDraw: React.FC<{
  className?: string;
  accent?: boolean;
}> = ({ className = '', accent = false }) => {
  const disabled = useEditorialMotionDisabled();

  if (disabled) {
    return (
      <div
        aria-hidden="true"
        className={`h-px w-full ${
          accent ? 'bg-[var(--editorial-primary)]/45' : 'bg-[var(--editorial-border)]'
        } ${className}`}
      />
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.3 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
      className={`h-px w-full origin-left will-change-transform ${
        accent ? 'bg-[var(--editorial-primary)]/45' : 'bg-[var(--editorial-border)]'
      } ${className}`}
    />
  );
};

/**
 * Revelado tipográfico de edición impresa (y + opacity en compositor).
 */
export const EditorialEditionReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}> = ({ children, delay = 0, y = 14, className = '' }) => {
  const disabled = useEditorialMotionDisabled();

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.44, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Contenedor con coreografía escalonada para vitrinas de artículos y tarjetas.
 */
export const EditorialStaggerGroup: React.FC<{
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}> = ({ children, className = '', stagger = 0.05 }) => {
  const disabled = useEditorialMotionDisabled();

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const EditorialStaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const disabled = useEditorialMotionDisabled();

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.36, ease: EDITORIAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Paralaje editorial sutil dentro de marcos con overflow-hidden (solo translateY).
 */
export const EditorialBroadsheetParallax: React.FC<{
  children: React.ReactNode;
  className?: string;
  range?: number;
}> = ({ children, className = '', range = 18 }) => {
  const disabled = useEditorialMotionDisabled();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-range, range]);

  if (disabled) {
    return <div className={`overflow-hidden ${className}`}>{children}</div>;
  }

  return (
    <div ref={containerRef} className={`overflow-hidden ${className}`}>
      <motion.div style={{ y }} className="w-full h-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Transición ágil entre pestañas o pasos de consola/asistente (<= 180ms).
 */
export const EditorialTabTransition: React.FC<{
  tabKey: string;
  children: React.ReactNode;
  className?: string;
}> = ({ tabKey, children, className = '' }) => {
  const disabled = useEditorialMotionDisabled();

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={tabKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.17, ease: EDITORIAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Visualizador de ondas de estudio para reproductor de pódcast y boletines sonoros.
 */
export const EditorialAudioVisualizer: React.FC<{
  playing?: boolean;
  bars?: number;
  className?: string;
}> = ({ playing = false, bars = 5, className = '' }) => {
  const disabled = useEditorialMotionDisabled();

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-[2.5px] h-4 ${className}`}
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] rounded-full bg-current origin-bottom transition-transform duration-200 ${
            playing && !disabled ? 'editorial-eq-bar' : 'scale-y-[0.38] opacity-65'
          }`}
          style={{
            height: '100%',
            animationDelay: `${idx * 130}ms`,
          }}
        />
      ))}
    </span>
  );
};
