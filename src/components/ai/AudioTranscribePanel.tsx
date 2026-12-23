import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Mic, Square, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { buildWsUrl, floatTo16BitPCMBase64 } from '../../lib/pcmAudio';
import { downloadTextFile } from '../../lib/utils';
import { EditorialButton, EditorialNotice } from '../ui/EditorialPrimitives';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      resolve(str.includes(',') ? str.split(',')[1] : str);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de audio.'));
    reader.readAsDataURL(file);
  });
}

export const AudioTranscribePanel: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [mode, setMode] = useState<'live' | 'file'>('live');
  const [isRecording, setIsRecording] = useState(false);
  const [finalLines, setFinalLines] = useState<string[]>([]);
  const [interimText, setInterimText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileTranscript, setFileTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const procRef = useRef<ScriptProcessorNode | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const stopLive = () => {
    setIsRecording(false);
    setInterimText('');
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
      ctxRef.current?.close();
    } catch {
      // ignore
    }
    ctxRef.current = null;
    try {
      wsRef.current?.close();
    } catch {
      // ignore
    }
    wsRef.current = null;
  };

  useEffect(() => {
    return () => stopLive();
  }, []);

  const startLive = async () => {
    setError(null);
    setFinalLines([]);
    setInterimText('');
    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) throw new Error('Inicia sesión para transcribir audio en vivo.');

      const ws = new WebSocket(buildWsUrl('/ws/live-transcribe'));
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = async (event) => {
        let msg: { type?: string; text?: string; error?: string };
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (msg.type === 'error') {
          setError(msg.error || 'Error en transcripción en vivo.');
          stopLive();
          return;
        }
        if (msg.type === 'ready') {
          try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = mediaStream;
            const audioCtx = new AudioContext({ sampleRate: 16000 });
            ctxRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(mediaStream);
            const processor = audioCtx.createScriptProcessor(4096, 1, 1);
            procRef.current = processor;
            source.connect(processor);
            processor.connect(audioCtx.destination);
            processor.onaudioprocess = (e) => {
              if (wsRef.current?.readyState !== WebSocket.OPEN) return;
              const pcmBase64 = floatTo16BitPCMBase64(e.inputBuffer.getChannelData(0));
              wsRef.current.send(JSON.stringify({ type: 'audio', audio: pcmBase64 }));
            };
            setIsRecording(true);
          } catch {
            setError('No se pudo acceder al micrófono. Verifica los permisos del navegador.');
            stopLive();
          }
          return;
        }
        if (msg.type === 'interimTranscript' && msg.text) {
          setInterimText(msg.text);
        } else if (msg.type === 'transcript' && msg.text) {
          setInterimText('');
          setFinalLines((prev) => [...prev, msg.text!]);
        } else if (msg.type === 'closed') {
          stopLive();
        }
      };

      ws.onerror = () => {
        setError('No se pudo conectar con el servicio de transcripción en vivo.');
        stopLive();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la grabación.');
      stopLive();
    }
  };

  const handleTranscribeFile = async () => {
    if (!selectedFile || loading) return;
    setError(null);
    setFileTranscript('');
    if (selectedFile.size > 14 * 1024 * 1024) {
      setError('El archivo supera el límite de 14 MB.');
      return;
    }
    setLoading(true);
    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) throw new Error('Inicia sesión para transcribir archivos de audio.');
      const base64Data = await fileToBase64(selectedFile);
      const res = await fetch('/api/ai/transcribe-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mimeType: selectedFile.type || 'audio/mp3',
          base64Data,
        }),
      });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok || !data.transcript) {
        throw new Error(data.error || 'No se pudo transcribir el audio.');
      }
      setFileTranscript(data.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el archivo de audio.');
    } finally {
      setLoading(false);
    }
  };

  const combinedText = mode === 'live' ? [...finalLines, interimText].filter(Boolean).join(' ') : fileTranscript;

  const handleCopy = async () => {
    if (!combinedText) return;
    try {
      await navigator.clipboard.writeText(combinedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--editorial-border)]">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              stopLive();
              setMode('live');
              setError(null);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-display font-semibold cursor-pointer transition-colors ${
              mode === 'live'
                ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)]'
                : 'border-[var(--editorial-border)] text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
            }`}
          >
            En vivo (micrófono)
          </button>
          <button
            type="button"
            onClick={() => {
              stopLive();
              setMode('file');
              setError(null);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-display font-semibold cursor-pointer transition-colors ${
              mode === 'file'
                ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)]'
                : 'border-[var(--editorial-border)] text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
            }`}
          >
            Subir archivo de audio
          </button>
        </div>

        {combinedText && (
          <div className="flex items-center gap-2">
            <EditorialButton variant="ghost" size="sm" onClick={handleCopy}>
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </EditorialButton>
            <EditorialButton
              variant="secondary"
              size="sm"
              onClick={() => downloadTextFile('transcripcion-rda.txt', combinedText, 'text/plain;charset=utf-8')}
            >
              <Download className="w-3.5 h-3.5" />
              <span>.TXT</span>
            </EditorialButton>
          </div>
        )}
      </div>

      {mode === 'live' ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5">
          <div className="space-y-1">
            <p className="font-display text-sm font-bold text-[var(--editorial-ink)]">
              {isRecording ? 'Escuchando y transcribiendo en tiempo real' : 'Listo para grabar entrevista o rueda de prensa'}
            </p>
            <p className="text-xs font-editorial text-[var(--editorial-muted)]">
              Detección automática de idioma con <code>gemini-3.5-transcribe-live</code>.
            </p>
          </div>
          {isRecording ? (
            <EditorialButton variant="danger" onClick={stopLive}>
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Detener</span>
            </EditorialButton>
          ) : (
            <EditorialButton variant="primary" onClick={() => void startLive()}>
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Iniciar micrófono</span>
            </EditorialButton>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-lg border border-dashed border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-ink)] px-5 py-7 text-center cursor-pointer transition-colors space-y-2"
          >
            <input
              ref={fileRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/m4a,audio/ogg,audio/webm,audio/flac"
              className="hidden"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setError(null);
                setFileTranscript('');
              }}
            />
            <Upload className="w-5 h-5 mx-auto text-[var(--editorial-primary)]" aria-hidden="true" />
            <p className="font-display text-sm font-bold text-[var(--editorial-ink)]">
              {selectedFile ? selectedFile.name : 'Selecciona una grabación de audio (MP3, WAV, M4A, OGG, WebM)'}
            </p>
            <p className="text-xs font-editorial text-[var(--editorial-muted)]">
              Máximo 14 MB · Procesado con <code>gemini-3.5-transcribe</code>.
            </p>
          </div>
          <div className="flex justify-end">
            <EditorialButton
              variant="primary"
              loading={loading}
              disabled={!selectedFile}
              onClick={() => void handleTranscribeFile()}
            >
              Transcribir audio
            </EditorialButton>
          </div>
        </div>
      )}

      {error && <EditorialNotice tone="error">{error}</EditorialNotice>}

      <div className="min-h-[180px] rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5 font-editorial text-sm leading-relaxed whitespace-pre-wrap text-[var(--editorial-ink)]">
        {combinedText ? (
          <>
            {mode === 'live' ? finalLines.join(' ') : fileTranscript}
            {mode === 'live' && interimText && (
              <span className="text-[var(--editorial-muted)]"> {interimText}</span>
            )}
          </>
        ) : (
          <p className="text-[var(--editorial-muted)]">
            La transcripción aparecerá aquí conforme hables o subas un archivo de audio.
          </p>
        )}
      </div>
    </div>
  );
};
