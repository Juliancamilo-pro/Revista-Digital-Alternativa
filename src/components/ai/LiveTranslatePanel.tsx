import React, { useEffect, useRef, useState } from 'react';
import { Languages, Mic, Square } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { buildWsUrl, floatTo16BitPCMBase64, pcm24kBase64ToFloat32 } from '../../lib/pcmAudio';
import { EditorialButton, EditorialNotice } from '../ui/EditorialPrimitives';

const TARGET_LANGS = [
  { code: 'en', label: 'Inglés' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Francés' },
  { code: 'pt', label: 'Portugués' },
  { code: 'de', label: 'Alemán' },
  { code: 'it', label: 'Italiano' },
];

const VOICES = [
  { id: '', label: 'Espejo de voz original' },
  { id: 'Kore', label: 'Kore (femenina)' },
  { id: 'Charon', label: 'Charon (masculina)' },
  { id: 'Zephyr', label: 'Zephyr (cálida)' },
  { id: 'Puck', label: 'Puck (neutral)' },
];

export const LiveTranslatePanel: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [targetLang, setTargetLang] = useState('en');
  const [voiceName, setVoiceName] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [inputLines, setInputLines] = useState<string[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inCtxRef = useRef<AudioContext | null>(null);
  const outCtxRef = useRef<AudioContext | null>(null);
  const procRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  const stopSession = () => {
    setIsActive(false);
    nextStartTimeRef.current = 0;
    try {
      procRef.current?.disconnect();
    } catch {
      // ignore
    }
    procRef.current = null;
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {
      // ignore
    }
    streamRef.current = null;
    try {
      inCtxRef.current?.close();
    } catch {
      // ignore
    }
    inCtxRef.current = null;
    try {
      outCtxRef.current?.close();
    } catch {
      // ignore
    }
    outCtxRef.current = null;
    try {
      wsRef.current?.close();
    } catch {
      // ignore
    }
    wsRef.current = null;
  };

  useEffect(() => {
    return () => stopSession();
  }, []);

  const play24kChunk = (base64Pcm: string) => {
    const outCtx = outCtxRef.current;
    if (!outCtx) return;
    const float32 = pcm24kBase64ToFloat32(base64Pcm);
    if (float32.length === 0) return;
    const buffer = outCtx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32 as Float32Array<ArrayBuffer>, 0);
    const source = outCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outCtx.destination);
    const now = outCtx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now;
    }
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += buffer.duration;
  };

  const startSession = async () => {
    setError(null);
    setInputLines([]);
    setOutputLines([]);
    nextStartTimeRef.current = 0;

    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) throw new Error('Inicia sesión para usar la traducción en vivo.');

      const outCtx = new AudioContext({ sampleRate: 24000 });
      outCtxRef.current = outCtx;

      const ws = new WebSocket(buildWsUrl('/ws/live-translate'));
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'auth',
            token,
            targetLanguageCode: targetLang,
            voiceName,
          })
        );
      };

      ws.onmessage = async (event) => {
        let msg: { type?: string; text?: string; data?: string; error?: string };
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (msg.type === 'error') {
          setError(msg.error || 'Error en traducción en vivo.');
          stopSession();
          return;
        }
        if (msg.type === 'ready') {
          try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = mediaStream;
            const inCtx = new AudioContext({ sampleRate: 16000 });
            inCtxRef.current = inCtx;
            const source = inCtx.createMediaStreamSource(mediaStream);
            const processor = inCtx.createScriptProcessor(4096, 1, 1);
            procRef.current = processor;
            source.connect(processor);
            processor.connect(inCtx.destination);
            processor.onaudioprocess = (e) => {
              if (wsRef.current?.readyState !== WebSocket.OPEN) return;
              const pcmBase64 = floatTo16BitPCMBase64(e.inputBuffer.getChannelData(0));
              wsRef.current.send(JSON.stringify({ type: 'audio', audio: pcmBase64 }));
            };
            setIsActive(true);
          } catch {
            setError('No se pudo acceder al micrófono. Verifica los permisos del navegador.');
            stopSession();
          }
          return;
        }
        if (msg.type === 'audio' && msg.data) {
          play24kChunk(msg.data);
        } else if (msg.type === 'inputTranscript' && msg.text) {
          setInputLines((prev) => [...prev, msg.text!]);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          setOutputLines((prev) => [...prev, msg.text!]);
        } else if (msg.type === 'closed') {
          stopSession();
        }
      };

      ws.onerror = () => {
        setError('No se pudo conectar con el intérprete en vivo.');
        stopSession();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la traducción.');
      stopSession();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--editorial-border)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
          <div className="space-y-1">
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--editorial-muted)]">
              Idioma destino
            </label>
            <select
              disabled={isActive}
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-sm font-display font-semibold text-[var(--editorial-ink)] disabled:opacity-60"
            >
              {TARGET_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--editorial-muted)]">
              Voz de salida
            </label>
            <select
              disabled={isActive}
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-sm font-display font-semibold text-[var(--editorial-ink)] disabled:opacity-60"
            >
              {VOICES.map((v) => (
                <option key={v.id || 'mirror'} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isActive ? (
          <EditorialButton variant="danger" onClick={stopSession}>
            <Square className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Finalizar</span>
          </EditorialButton>
        ) : (
          <EditorialButton variant="primary" onClick={() => void startSession()}>
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Iniciar intérprete</span>
          </EditorialButton>
        )}
      </div>

      {error && <EditorialNotice tone="error">{error}</EditorialNotice>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="min-h-[200px] rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5 space-y-2">
          <p className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-muted)]">
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Voz original detectada</span>
          </p>
          <p className="font-editorial text-sm leading-relaxed text-[var(--editorial-ink)] whitespace-pre-wrap">
            {inputLines.length > 0
              ? inputLines.join(' ')
              : 'Usa audífonos para evitar eco y habla al micrófono para comenzar.'}
          </p>
        </div>

        <div className="min-h-[200px] rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5 space-y-2">
          <p className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
            <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Traducción simultánea</span>
          </p>
          <p className="font-editorial text-sm leading-relaxed text-[var(--editorial-ink)] whitespace-pre-wrap">
            {outputLines.length > 0
              ? outputLines.join(' ')
              : 'La traducción en voz (24 kHz) y texto aparecerá aquí en tiempo real.'}
          </p>
        </div>
      </div>
    </div>
  );
};
