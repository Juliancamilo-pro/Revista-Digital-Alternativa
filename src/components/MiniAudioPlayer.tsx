import React from 'react';
import {
  ExternalLink,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMediaPlayer } from '../context/MediaPlayerContext';
import { useSite } from '../context/SiteContext';
import { formatSecondsToTimestamp, sanitizeExternalUrl } from '../lib/utils';
import {
  EDITORIAL_EASE,
  EditorialAudioVisualizer,
  useEditorialMotionDisabled,
} from './ui/EditorialMotion';

const SPEED_OPTIONS = [1, 1.5, 2];

export const MiniAudioPlayer: React.FC = () => {
  const {
    currentTrack,
    queue,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    volume,
    isMuted,
    playbackError,
    togglePlayPause,
    seekTo,
    skipBy,
    setPlaybackRate,
    setVolume,
    toggleMute,
    playNextInQueue,
    closePlayer,
  } = useMediaPlayer();
  const { navigate } = useSite();
  const motionDisabled = useEditorialMotionDisabled();

  const progressScale = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const idxInQueue = currentTrack ? queue.findIndex((q) => q.postId === currentTrack.postId) : -1;
  const hasNext = idxInQueue >= 0 && idxInQueue + 1 < queue.length;

  const cycleRate = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
  };

  const dockInner = currentTrack ? (
    <div className="bg-[#121111]/96 backdrop-blur-md text-[#F4F1EA] border-t border-white/10 shadow-2xl">
      {/* Barra superior interactiva de avance (GPU scaleX) */}
      <div className="relative h-1.5 w-full bg-white/10 group overflow-hidden">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[var(--editorial-primary)] to-[var(--editorial-accent)] transition-transform duration-150 will-change-transform"
          style={{ transform: `scaleX(${progressScale})` }}
        />
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(duration || 100))}
          value={Math.floor(currentTime)}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Posición del audio"
          className="absolute inset-0 w-full h-3 -top-1 opacity-0 cursor-pointer"
        />
      </div>

      <div className="max-w-7xl mx-auto h-[62px] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => navigate(`/articulo/${currentTrack.slug}`)}
          className="min-w-0 flex items-center gap-3 text-left cursor-pointer group"
        >
          <span className="w-9 h-9 rounded-xl bg-[var(--editorial-primary)]/20 border border-[var(--editorial-primary)]/40 text-[var(--editorial-primary)] flex items-center justify-center shrink-0">
            {isPlaying ? (
              <EditorialAudioVisualizer playing bars={4} className="h-3.5" />
            ) : (
              <Headphones className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-xs sm:text-sm font-display font-bold truncate group-hover:text-white transition-colors">
              {currentTrack.title}
            </span>
            {playbackError ? (
              <span className="block text-[11px] text-amber-300 truncate">
                No se pudo cargar el audio en línea
              </span>
            ) : (
              <span className="block text-[11px] text-neutral-400 truncate">
                {currentTrack.authorName}
                {currentTrack.episodeNumber ? ` · Ep. ${currentTrack.episodeNumber}` : ''}
                {queue.length > 1 && idxInQueue >= 0 ? ` · Pista ${idxInQueue + 1} de ${queue.length}` : ''}
              </span>
            )}
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {playbackError && sanitizeExternalUrl(currentTrack.mediaUrl) && (
            <a
              href={sanitizeExternalUrl(currentTrack.mediaUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-amber-500/40 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-900/30"
            >
              <span>Abrir audio</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}

          <span className="hidden md:inline font-tabular text-[11px] text-neutral-400">
            {formatSecondsToTimestamp(currentTime)} / {formatSecondsToTimestamp(duration)}
          </span>

          <button
            type="button"
            onClick={() => skipBy(-10)}
            aria-label="Retroceder 10 segundos"
            title="Retroceder 10 s"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-full hover:bg-white/10 text-neutral-300 text-[11px] font-tabular cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>10s</span>
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pausar audio' : 'Reproducir audio'}
            className="w-9 h-9 rounded-full bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white flex items-center justify-center cursor-pointer transition-all active:scale-95 shadow-sm"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => skipBy(10)}
            aria-label="Adelantar 10 segundos"
            title="Adelantar 10 s"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-full hover:bg-white/10 text-neutral-300 text-[11px] font-tabular cursor-pointer transition-colors"
          >
            <span>10s</span>
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {hasNext && (
            <button
              type="button"
              onClick={playNextInQueue}
              aria-label="Siguiente episodio"
              title="Siguiente episodio"
              className="p-2 rounded-full hover:bg-white/10 text-neutral-300 cursor-pointer transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          )}

          <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-white/10">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted || volume === 0 ? 'Activar sonido' : 'Silenciar audio'}
              className="p-1.5 rounded-full hover:bg-white/10 text-neutral-300 cursor-pointer transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volumen del reproductor"
              className="w-16 accent-[var(--editorial-primary)] cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={cycleRate}
            aria-label="Cambiar velocidad de reproducción"
            title="Velocidad: 1x, 1.5x, 2x"
            className="px-2.5 py-1 rounded-full border border-white/20 font-tabular text-[11px] font-semibold text-neutral-200 hover:border-white/50 cursor-pointer transition-colors"
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={closePlayer}
            aria-label="Cerrar reproductor"
            className="p-2 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <AnimatePresence>
      {currentTrack && (
        <motion.aside
          key="mini-audio-player-dock"
          aria-label="Reproductor de audio continuo"
          initial={motionDisabled ? false : { y: 28, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={motionDisabled ? undefined : { y: 28, opacity: 0 }}
          transition={{ duration: motionDisabled ? 0 : 0.24, ease: EDITORIAL_EASE }}
          className="fixed bottom-0 inset-x-0 z-50"
        >
          {dockInner}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
