import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioTrackItem } from '../../context/MediaPlayerContext';
import { formatSecondsToTimestamp, sanitizeExternalUrl } from '../../lib/utils';
import { GalleryItem, Post } from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';
import { SmartEmbedPlayer } from '../media/SmartEmbedPlayer';

interface ArticleMediaStageProps {
  post: Post;
  mediaInspected: { kind: string; src: string } | null;
  videoStartSec?: number;
  isDataSaverActive: boolean;
  onVideoElementReady: (el: HTMLVideoElement | null) => void;
  onSeekVideoChapter: (sec: number) => void;
  transcriptOpen: boolean;
  setTranscriptOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isThisAudioPlaying: boolean;
  isThisAudioLoaded: boolean;
  currentAudioUrl: string;
  globalAudioRate: number;
  globalAudioVolume: number;
  globalAudioMuted: boolean;
  globalAudioTime: number;
  globalAudioDuration: number;
  globalAudioError: string | null;
  onPlayCurrentEpisode: (seekSeconds?: number) => void;
  onSkipBy: (sec: number) => void;
  onSetPlaybackRate: (rate: number) => void;
  onToggleMute: () => void;
  onSetVolume: (v: number) => void;
  onSeekTo: (sec: number) => void;
  seriesEpisodes: Post[];
  seriesAudioQueue: AudioTrackItem[];
  onNavigate: (path: string) => void;
  onOpenGalleryIndex: (idx: number) => void;
}

export const ArticleMediaStage: React.FC<ArticleMediaStageProps> = ({
  post,
  mediaInspected,
  videoStartSec,
  isDataSaverActive,
  onVideoElementReady,
  onSeekVideoChapter,
  transcriptOpen,
  setTranscriptOpen,
  isThisAudioPlaying,
  isThisAudioLoaded,
  currentAudioUrl,
  globalAudioRate,
  globalAudioVolume,
  globalAudioMuted,
  globalAudioTime,
  globalAudioDuration,
  globalAudioError,
  onPlayCurrentEpisode,
  onSkipBy,
  onSetPlaybackRate,
  onToggleMute,
  onSetVolume,
  onSeekTo,
  seriesEpisodes,
  onNavigate,
  onOpenGalleryIndex,
}) => {
  return (
    <>
      {/* Documento adjunto */}
      {post.type === 'document' && sanitizeExternalUrl(post.mediaUrl || '') && (
        <div className="max-w-4xl mx-auto mt-8 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Documento adjunto para lectura y descarga
              </p>
              <p className="font-display text-lg font-bold mt-0.5 text-[var(--editorial-ink)]">
                {post.documentTitle || post.title}
              </p>
            </div>
          </div>
          <a
            href={sanitizeExternalUrl(post.mediaUrl || '')}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Abrir / Descargar PDF</span>
          </a>
        </div>
      )}

      {/* Reproductor de Video */}
      {post.type === 'video' && post.mediaUrl && (
        <section className="max-w-4xl mx-auto mt-8 space-y-4">
          <SmartEmbedPlayer
            url={post.mediaUrl}
            title={post.title}
            posterUrl={post.coverImage}
            kindHint="video"
            startSeconds={videoStartSec}
            subtitlesUrl={post.mediaSubtitlesUrl}
            isDataSaverActive={isDataSaverActive}
            onVideoElementReady={onVideoElementReady}
          />

          {post.mediaDurationLabel && (
            <p className="text-xs font-tabular text-[var(--editorial-muted)]">
              Duración total: {post.mediaDurationLabel}
            </p>
          )}

          {post.mediaChapters && post.mediaChapters.length > 0 && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2.5">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Capítulos del video
              </p>
              <div className="flex flex-wrap gap-2">
                {post.mediaChapters.map((chap) => (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => onSeekVideoChapter(chap.timeSec)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] text-xs cursor-pointer transition-colors"
                  >
                    <span className="font-tabular font-bold text-[var(--editorial-primary)]">
                      {formatSecondsToTimestamp(chap.timeSec)}
                    </span>
                    <span>{chap.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {post.mediaTranscript && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4">
              <button
                type="button"
                onClick={() => setTranscriptOpen((v) => !v)}
                className="w-full flex items-center justify-between font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <span>Transcripción del video</span>
                {transcriptOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {transcriptOpen && (
                <p className="mt-3 text-sm leading-relaxed text-[var(--editorial-muted)] whitespace-pre-line">
                  {post.mediaTranscript}
                </p>
              )}
            </div>
          )}

          {post.mediaRelatedLinks && post.mediaRelatedLinks.length > 0 && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Recursos mencionados
              </p>
              <ul className="space-y-1 text-xs">
                {post.mediaRelatedLinks.map((lnk, i) => (
                  <li key={i} className="flex items-center justify-between gap-2">
                    <span>{lnk.label}</span>
                    {lnk.url && sanitizeExternalUrl(lnk.url) && (
                      <a
                        href={sanitizeExternalUrl(lnk.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--editorial-primary)] hover:underline inline-flex items-center gap-1"
                      >
                        Abrir <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Reproductor de Audio / Pódcast */}
      {post.type === 'audio' && post.mediaUrl && (
        <section className="max-w-4xl mx-auto mt-8 space-y-4">
          <div className="rounded-2xl border border-neutral-800 bg-[#141414] text-white p-5 sm:p-6 space-y-4 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#FCA5A5]">
                <Headphones className="w-4 h-4" aria-hidden="true" />
                <span>
                  {post.seasonNumber || post.episodeNumber
                    ? `Pódcast · ${post.seasonNumber ? `Temp. ${post.seasonNumber} ` : ''}${
                        post.episodeNumber ? `Ep. ${post.episodeNumber}` : ''
                      }`
                    : 'Reproductor de pódcast y crónica sonora'}
                </span>
              </div>
              {post.mediaDurationLabel && (
                <span className="font-tabular text-xs text-neutral-400">
                  Duración: {post.mediaDurationLabel}
                </span>
              )}
            </div>

            {mediaInspected?.kind === 'iframe' || mediaInspected?.kind === 'link' ? (
              <SmartEmbedPlayer
                url={post.mediaUrl}
                title={post.title}
                posterUrl={post.coverImage}
                kindHint="audio"
                isDataSaverActive={isDataSaverActive}
                compact
              />
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayCurrentEpisode()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      {isThisAudioPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>
                        {isThisAudioPlaying ? 'Pausar episodio' : isThisAudioLoaded ? 'Reanudar' : 'Reproducir episodio'}
                      </span>
                    </button>

                    {isThisAudioLoaded && (
                      <>
                        <button
                          type="button"
                          onClick={() => onSkipBy(-10)}
                          aria-label="Retroceder 10 segundos"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-neutral-700 hover:border-white text-neutral-300 text-xs font-tabular cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>-10 s</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSkipBy(10)}
                          aria-label="Adelantar 10 segundos"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-neutral-700 hover:border-white text-neutral-300 text-xs font-tabular cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>+10 s</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-tabular">
                      <span className="text-neutral-400">Velocidad:</span>
                      {[1, 1.5, 2].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => onSetPlaybackRate(r)}
                          className={`px-2.5 py-0.5 rounded-full border cursor-pointer ${
                            globalAudioRate === r
                              ? 'bg-[var(--editorial-primary)] border-[var(--editorial-primary)] text-white'
                              : 'border-neutral-700 text-neutral-300'
                          }`}
                        >
                          {r}x
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onToggleMute}
                        aria-label={globalAudioMuted || globalAudioVolume === 0 ? 'Activar sonido' : 'Silenciar'}
                        className="p-1.5 rounded-full border border-neutral-700 hover:border-white text-neutral-300 cursor-pointer"
                      >
                        {globalAudioMuted || globalAudioVolume === 0 ? (
                          <VolumeX className="w-3.5 h-3.5 text-[#FCA5A5]" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={globalAudioMuted ? 0 : globalAudioVolume}
                        onChange={(e) => onSetVolume(Number(e.target.value))}
                        aria-label="Volumen del episodio"
                        className="w-20 accent-[var(--editorial-primary)] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {isThisAudioLoaded && globalAudioError && currentAudioUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-950/50 border border-red-800/70 px-3.5 py-2 text-xs text-red-200">
                    <span>No se pudo reproducir el archivo de audio directamente en el navegador.</span>
                    <a
                      href={currentAudioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-display font-bold uppercase text-white underline"
                    >
                      <span>Abrir audio</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {isThisAudioLoaded && (
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, Math.floor(globalAudioDuration || 100))}
                      value={Math.floor(globalAudioTime)}
                      onChange={(e) => onSeekTo(Number(e.target.value))}
                      aria-label="Barra de progreso del episodio"
                      className="w-full accent-[var(--editorial-primary)] cursor-pointer"
                    />
                    <div className="flex justify-between font-tabular text-[11px] text-neutral-400">
                      <span>{formatSecondsToTimestamp(globalAudioTime)}</span>
                      <span>{formatSecondsToTimestamp(globalAudioDuration)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {post.mediaChapters && post.mediaChapters.length > 0 && (
              <div className="pt-3 border-t border-neutral-800 space-y-2">
                <p className="font-display text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Capítulos del episodio
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {post.mediaChapters.map((chap) => (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => onPlayCurrentEpisode(chap.timeSec)}
                      className="text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-start gap-2.5 cursor-pointer transition-colors"
                    >
                      <span className="font-tabular text-xs font-bold text-[#FCA5A5] shrink-0">
                        {formatSecondsToTimestamp(chap.timeSec)}
                      </span>
                      <span className="text-xs text-neutral-200">{chap.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {post.episodeNotes && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-1.5">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Notas del episodio
              </p>
              <p className="text-sm leading-relaxed text-[var(--editorial-muted)] whitespace-pre-line">
                {post.episodeNotes}
              </p>
            </div>
          )}

          {post.mediaTranscript && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4">
              <button
                type="button"
                onClick={() => setTranscriptOpen((v) => !v)}
                className="w-full flex items-center justify-between font-display text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <span>Transcripción completa del episodio</span>
                {transcriptOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {transcriptOpen && (
                <p className="mt-3 text-sm leading-relaxed text-[var(--editorial-muted)] whitespace-pre-line">
                  {post.mediaTranscript}
                </p>
              )}
            </div>
          )}

          {seriesEpisodes.length > 1 && (
            <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2.5">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Más episodios en {post.seriesTitle || 'esta serie'}
              </p>
              <ul className="divide-y divide-[var(--editorial-border)]">
                {seriesEpisodes.map((ep) => (
                  <li key={ep.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <a
                      href={`/articulo/${ep.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/articulo/${ep.slug}`);
                      }}
                      className={`hover:text-[var(--editorial-primary)] truncate ${
                        ep.id === post.id ? 'font-bold text-[var(--editorial-primary)]' : ''
                      }`}
                    >
                      {ep.episodeNumber ? `Ep. ${ep.episodeNumber} · ` : ''}
                      {ep.title}
                    </a>
                    {ep.mediaDurationLabel && (
                      <span className="font-tabular text-[var(--editorial-muted)] shrink-0">
                        {ep.mediaDurationLabel}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Galería fotográfica */}
      {post.galleryItems && post.galleryItems.length > 0 && (
        <section className="max-w-4xl mx-auto mt-8 space-y-4">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider border-b border-[var(--editorial-border)] pb-2 text-[var(--editorial-ink)]">
            Galería fotográfica ({post.galleryItems.length} imágenes)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {post.galleryItems.map((item: GalleryItem, idx: number) => (
              <figure
                key={item.id}
                onClick={() => onOpenGalleryIndex(idx)}
                className="group cursor-pointer rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <EditorialImage
                    src={item.url}
                    alt={item.alt || item.caption}
                    fallbackTitle={item.caption}
                    fallbackCategory="Galería"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-black/70 text-white p-2 opacity-80 group-hover:opacity-100">
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <figcaption className="p-3.5 text-xs text-[var(--editorial-muted)] leading-relaxed">
                  <p>{item.caption}</p>
                  {item.credit && (
                    <p className="mt-1 font-display uppercase tracking-wider">Crédito: {item.credit}</p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
};
