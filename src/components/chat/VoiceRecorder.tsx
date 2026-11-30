import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Square, Trash2 } from 'lucide-react';

interface VoiceRecorderProps {
  disabled?: boolean;
  onSendAudio: (blob: Blob, durationSec: number) => Promise<void>;
  onError: (msg: string) => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  disabled,
  onSendAudio,
  onError,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const startMsRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startRecording = async () => {
    if (disabled || recording || sending) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError('Tu navegador no admite grabación de audio directa.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mediaRecorderRef.current = recorder;
      startMsRef.current = Date.now();
      setSeconds(0);
      setRecording(true);
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - startMsRef.current) / 1000));
      }, 500);
    } catch {
      onError('Permite el acceso al micrófono para enviar notas de voz.');
    }
  };

  const stopAndCancel = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    chunksRef.current = [];
    setRecording(false);
    setSeconds(0);
  };

  const stopAndSend = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (timerRef.current) window.clearInterval(timerRef.current);
    const durationSec = Math.max(1, Math.round((Date.now() - startMsRef.current) / 1000));
    rec.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      chunksRef.current = [];
      setRecording(false);
      setSeconds(0);
      if (blob.size < 200) {
        onError('La nota de voz fue demasiado corta.');
        return;
      }
      setSending(true);
      try {
        await onSendAudio(blob, durationSec);
      } catch (err) {
        onError(err instanceof Error ? err.message : 'No se pudo enviar la nota de voz.');
      } finally {
        setSending(false);
      }
    };
    if (rec.state !== 'inactive') rec.stop();
  };

  if (recording) {
    const mins = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-600/12 border border-red-500/40 text-xs">
        <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" aria-hidden="true" />
        <span className="font-tabular font-bold text-red-700 dark:text-red-300">
          {String(mins).padStart(2, '0')}:{String(rem).padStart(2, '0')}
        </span>
        <button
          type="button"
          onClick={stopAndCancel}
          aria-label="Cancelar nota de voz"
          className="p-1 text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={stopAndSend}
          aria-label="Enviar nota de voz"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--editorial-primary)] text-white font-display font-bold uppercase cursor-pointer"
        >
          <Square className="w-3 h-3" />
          <Send className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || sending}
      onClick={startRecording}
      aria-label="Grabar nota de voz"
      title="Grabar nota de voz"
      className="p-2 rounded-full border border-[var(--editorial-border)] text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors disabled:opacity-50"
    >
      <Mic className="w-4 h-4" />
    </button>
  );
};
