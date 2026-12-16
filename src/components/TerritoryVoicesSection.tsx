import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Copy,
  FileAudio,
  MapPin,
  MessageSquarePlus,
  Mic,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  UserX,
  Volume2,
} from 'lucide-react';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { checkActionCooldown, markActionCooldown } from '../lib/appCheck';
import { db, storage } from '../lib/firebase';
import { TOLIMA_MUNICIPALITIES, formatIsoDateEs } from '../lib/tolimaData';
import { generateId, sanitizeExternalUrl, toDate } from '../lib/utils';
import { TerritoryVoice, TerritoryVoiceFormat } from '../types/editorial';
import {
  EditorialButton,
  EditorialNotice,
  EmptyState,
  FilterChip,
  SectionHeader,
  editorialInputClass,
} from './ui/EditorialPrimitives';

const MAX_AUDIO_SECONDS = 90;
const MAX_INLINE_AUDIO_DATA_URL_LENGTH = 360000;

function generateWithdrawalCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `VT-${suffix}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de audio.'));
    reader.readAsDataURL(blob);
  });
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface TerritoryVoicesSectionProps {
  initialMunicipality?: string;
}

export const TerritoryVoicesSection: React.FC<TerritoryVoicesSectionProps> = ({
  initialMunicipality,
}) => {
  const { firebaseUser } = useAuth();
  const { navigate } = useSite();

  const [voices, setVoices] = useState<TerritoryVoice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(true);
  const [selectedMunicipalityFilter, setSelectedMunicipalityFilter] = useState<string>(
    initialMunicipality || 'all'
  );
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [municipality, setMunicipality] = useState<string>('Flandes');
  const [mediaType, setMediaType] = useState<TerritoryVoiceFormat>('text');
  const [title, setTitle] = useState('');
  const [textBody, setTextBody] = useState('');
  const [publishName, setPublishName] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState('');

  // Audio recording / upload state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>('');
  const [audioDurationSeconds, setAudioDurationSeconds] = useState<number>(0);
  const [audioUploadNotice, setAudioUploadNotice] = useState<string>('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Submission feedback
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    withdrawalCode: string;
    municipality: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'territory_voices'),
      where('status', '==', 'approved'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as TerritoryVoice)
          .sort(
            (a, b) =>
              toDate(b.reviewedAt || b.createdAt).getTime() -
              toDate(a.reviewedAt || a.createdAt).getTime()
          );
        setVoices(list);
        setLoadingVoices(false);
      },
      (err) => {
        console.warn('territory_voices listener:', err);
        setLoadingVoices(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  const countsByMunicipality = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of voices) {
      map.set(v.municipality, (map.get(v.municipality) || 0) + 1);
    }
    return map;
  }, [voices]);

  const quickMunicipalityChips = useMemo(() => {
    const priority = ['Flandes', 'Ibagué', 'Espinal', 'Melgar', 'Chaparral', 'Honda', 'Líbano', 'Planadas'];
    const withVoices = Array.from(countsByMunicipality.keys());
    return Array.from(new Set([...priority, ...withVoices])).slice(0, 12);
  }, [countsByMunicipality]);

  const filteredVoices = useMemo(() => {
    if (selectedMunicipalityFilter === 'all') return voices;
    return voices.filter((v) => v.municipality === selectedMunicipalityFilter);
  }, [voices, selectedMunicipalityFilter]);

  const clearAudio = () => {
    if (audioPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setAudioBlob(null);
    setAudioPreviewUrl('');
    setAudioDurationSeconds(0);
    setRecordingSeconds(0);
    setAudioUploadNotice('');
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setFormError('');
    setAudioUploadNotice('');
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setFormError('Tu navegador no permite grabar audio desde el micrófono. Puedes adjuntar un archivo de audio o escribir tu testimonio.');
      return;
    }
    try {
      clearAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 24000,
      });
      mediaRecorderRef.current = recorder;

      let elapsed = 0;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const finalType = mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: finalType });
        if (blob.size > 0) {
          setAudioBlob(blob);
          setAudioPreviewUrl(URL.createObjectURL(blob));
          setAudioDurationSeconds(Math.max(1, elapsed));
        }
      };

      recorder.start(500);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        elapsed += 1;
        setRecordingSeconds(elapsed);
        if (elapsed >= MAX_AUDIO_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } catch {
      setFormError('No fue posible acceder al micrófono. Verifica el permiso en tu navegador o adjunta un archivo de audio.');
    }
  };

  const handleAudioFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setAudioUploadNotice('');
    if (!file.type.startsWith('audio/')) {
      setFormError('Selecciona un archivo de audio válido (MP3, OGG, M4A o WebM).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFormError('El audio supera el límite de 15 MB.');
      return;
    }
    clearAudio();
    setAudioBlob(file);
    const url = URL.createObjectURL(file);
    setAudioPreviewUrl(url);
    setAudioUploadNotice(`Archivo cargado: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (websiteTrap.trim()) {
      setSubmittedReceipt({ withdrawalCode: generateWithdrawalCode(), municipality });
      return;
    }

    const cooldown = checkActionCooldown('territory_voice', 25000);
    if (!cooldown.allowed) {
      setFormError(`Espera ${cooldown.remainingSec} segundos antes de enviar otro testimonio.`);
      return;
    }

    const validMuni = TOLIMA_MUNICIPALITIES.find((m) => m.name === municipality);
    if (!validMuni) {
      setFormError('Selecciona un municipio válido del Tolima.');
      return;
    }

    if (!consentAccepted) {
      setFormError('Debes aceptar el consentimiento informado (Ley 1581 de 2012) antes de enviar.');
      return;
    }

    if (publishName && authorName.trim().length < 2) {
      setFormError('Escribe tu nombre o marca la opción de no publicar tu nombre.');
      return;
    }

    const cleanText = textBody.trim();
    if (mediaType === 'text' && cleanText.length < 20) {
      setFormError('Escribe un testimonio de al menos 20 caracteres para que la redacción pueda contextualizarlo.');
      return;
    }

    if (mediaType === 'audio' && !audioBlob) {
      setFormError('Graba un audio con tu micrófono o adjunta un archivo de audio antes de enviar.');
      return;
    }

    setSubmitting(true);
    try {
      let resolvedAudioUrl = '';
      if (mediaType === 'audio' && audioBlob) {
        if (firebaseUser) {
          const ext = audioBlob.type.includes('mp4')
            ? 'm4a'
            : audioBlob.type.includes('mpeg')
            ? 'mp3'
            : audioBlob.type.includes('ogg')
            ? 'ogg'
            : 'webm';
          const storageRef = ref(
            storage,
            `media/${firebaseUser.uid}/territory-voices/voz-${Date.now()}.${ext}`
          );
          await uploadBytes(storageRef, audioBlob, {
            contentType: audioBlob.type || 'audio/webm',
          });
          resolvedAudioUrl = await getDownloadURL(storageRef);
        } else {
          const dataUrl = await blobToDataUrl(audioBlob);
          if (dataUrl.length > MAX_INLINE_AUDIO_DATA_URL_LENGTH) {
            setFormError(
              'El archivo de audio es demasiado grande para envío sin sesión iniciada. Graba un mensaje de hasta 60 segundos desde el micrófono o inicia sesión para adjuntar audios más largos.'
            );
            setSubmitting(false);
            return;
          }
          resolvedAudioUrl = dataUrl;
        }
      }

      const id = generateId('voice');
      const withdrawalCode = generateWithdrawalCode();
      const safeAuthorName = publishName ? authorName.trim().slice(0, 100) : '';

      const payload: Record<string, unknown> = {
        id,
        municipality: validMuni.name,
        subregion: validMuni.subregion,
        format: mediaType,
        title: title.trim().slice(0, 120),
        bodyText: cleanText.slice(0, 2400),
        audioUrl: resolvedAudioUrl,
        audioDurationSec:
          mediaType === 'audio' ? Math.max(0, Math.min(600, Math.round(audioDurationSeconds))) : 0,
        publishName: Boolean(publishName),
        authorName: safeAuthorName,
        consentAccepted: true,
        withdrawalCode,
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'territory_voices', id), payload);
      markActionCooldown('territory_voice');

      setSubmittedReceipt({ withdrawalCode, municipality: validMuni.name });
      setTitle('');
      setTextBody('');
      setAuthorName('');
      setPublishName(false);
      setConsentAccepted(false);
      clearAudio();
    } catch (err) {
      console.error('Error enviando testimonio territorial:', err);
      setFormError('No fue posible registrar tu testimonio en este momento. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="voces-del-territorio"
      aria-label="Voces del territorio"
      className="space-y-6 rounded-2xl editorial-double-rule-crimson border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] p-5 sm:p-8 shadow-xs"
    >
      <SectionHeader
        kicker="Participación territorial · Fase 3"
        title="Voces del territorio"
        subtitle="Testimonios en texto o audio enviados desde Flandes y los 47 municipios del Tolima. Nada se publica sin revisión y aprobación editorial."
        action={
          <EditorialButton
            variant={showForm ? 'secondary' : 'primary'}
            size="md"
            onClick={() => {
              setShowForm((prev) => !prev);
              setSubmittedReceipt(null);
              setFormError('');
            }}
          >
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? 'Ocultar formulario' : 'Enviar mi testimonio'}</span>
          </EditorialButton>
        }
      />

      {/* Aviso de garantías editoriales y retiro */}
      <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--editorial-muted)]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[var(--editorial-primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-editorial leading-relaxed">
            <strong className="text-[var(--editorial-ink)]">Revisión previa y protección de identidad:</strong>{' '}
            Puedes elegir no publicar tu nombre. Todo testimonio pasa por revisión de la dirección editorial antes de aparecer aquí y puedes solicitar su retiro definitivo en cualquier momento desde{' '}
            <button
              type="button"
              onClick={() => navigate('/contacto')}
              className="font-bold text-[var(--editorial-primary)] underline cursor-pointer"
            >
              Contacto y rectificaciones
            </button>{' '}
            indicando tu código de referencia.
          </p>
        </div>
      </div>

      {/* Formulario de envío */}
      {showForm && (
        <div className="rounded-xl border border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)] p-5 sm:p-6 space-y-5">
          {submittedReceipt ? (
            <div className="space-y-4">
              <EditorialNotice tone="success">
                <strong className="block font-display uppercase tracking-wider mb-0.5">
                  Testimonio recibido para revisión editorial
                </strong>
                Tu testimonio desde <strong>{submittedReceipt.municipality}</strong> quedó en cola privada de moderación. No será visible públicamente hasta que la dirección editorial lo apruebe.
              </EditorialNotice>

              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2.5">
                <p className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
                  Guarda tu código de retiro (Ley 1581 de 2012)
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <code className="px-3.5 py-1.5 rounded-sm bg-[#111112] text-white font-tabular text-base font-extrabold tracking-widest">
                    {submittedReceipt.withdrawalCode}
                  </code>
                  <EditorialButton
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopyCode(submittedReceipt.withdrawalCode)}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedCode ? 'Código copiado' : 'Copiar código'}</span>
                  </EditorialButton>
                </div>
                <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
                  Si en cualquier momento deseas retirar o corregir tu testimonio, escríbenos en{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/contacto')}
                    className="font-bold text-[var(--editorial-primary)] underline cursor-pointer"
                  >
                    Contacto y rectificaciones
                  </button>{' '}
                  citando el código <strong>{submittedReceipt.withdrawalCode}</strong>.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setSubmittedReceipt(null)}
                >
                  Enviar otro testimonio
                </EditorialButton>
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSubmittedReceipt(null);
                    setShowForm(false);
                  }}
                >
                  Cerrar formulario
                </EditorialButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={websiteTrap}
                onChange={(e) => setWebsiteTrap(e.target.value)}
                className="hidden"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="voice-municipality"
                    className="block font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]"
                  >
                    Municipio del Tolima *
                  </label>
                  <select
                    id="voice-municipality"
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className={editorialInputClass}
                    required
                  >
                    {TOLIMA_MUNICIPALITIES.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name} {m.isEditorialHome ? '(Sede editorial)' : `· ${m.subregion}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
                    Formato del testimonio *
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMediaType('text')}
                      className={`min-h-[44px] px-3 rounded-sm border font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-center gap-2 ${
                        mediaType === 'text'
                          ? 'bg-[var(--editorial-primary)] border-[var(--editorial-primary)] text-white'
                          : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)]'
                      }`}
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Texto escrito</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaType('audio')}
                      className={`min-h-[44px] px-3 rounded-sm border font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-center gap-2 ${
                        mediaType === 'audio'
                          ? 'bg-[var(--editorial-primary)] border-[var(--editorial-primary)] text-white'
                          : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)]'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Nota de audio</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="voice-title"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]"
                >
                  Tema o titular breve (opcional)
                </label>
                <input
                  id="voice-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="EJEMPLO: Estado del puente peatonal en la vereda o acceso al agua"
                  className={editorialInputClass}
                />
              </div>

              {mediaType === 'audio' && (
                <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[var(--editorial-ink)] flex items-center gap-1.5">
                      <FileAudio className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
                      <span>Grabar o adjuntar audio (máx. {MAX_AUDIO_SECONDS}s con micrófono)</span>
                    </p>
                    {isRecording && (
                      <span className="font-tabular text-xs font-extrabold text-[var(--editorial-primary)] animate-pulse">
                        ● Grabando {formatSeconds(recordingSeconds)} / {formatSeconds(MAX_AUDIO_SECONDS)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!isRecording ? (
                      <EditorialButton type="button" variant="primary" size="sm" onClick={startRecording}>
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{audioPreviewUrl ? 'Grabar de nuevo' : 'Grabar con micrófono'}</span>
                      </EditorialButton>
                    ) : (
                      <EditorialButton type="button" variant="ink" size="sm" onClick={stopRecording}>
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Detener grabación</span>
                      </EditorialButton>
                    )}

                    <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)] text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                      <span>Adjuntar archivo de audio</span>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={handleAudioFileSelected}
                        className="sr-only"
                      />
                    </label>

                    {audioPreviewUrl && (
                      <button
                        type="button"
                        onClick={clearAudio}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs font-display font-bold uppercase text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Quitar audio</span>
                      </button>
                    )}
                  </div>

                  {audioUploadNotice && (
                    <p className="text-xs text-[var(--editorial-muted)]">{audioUploadNotice}</p>
                  )}

                  {audioPreviewUrl && (
                    <div className="pt-1 space-y-1">
                      <audio controls src={audioPreviewUrl} className="w-full h-10" />
                      {audioDurationSeconds > 0 && (
                        <p className="text-[11px] font-tabular text-[var(--editorial-muted)]">
                          Duración aproximada: {formatSeconds(audioDurationSeconds)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="voice-text"
                  className="block font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]"
                >
                  {mediaType === 'audio'
                    ? 'Contexto o transcripción breve (opcional)'
                    : 'Tu testimonio *'}
                </label>
                <textarea
                  id="voice-text"
                  rows={4}
                  maxLength={2400}
                  value={textBody}
                  onChange={(e) => setTextBody(e.target.value)}
                  placeholder="Cuéntanos qué sucede en tu barrio, vereda o municipio. Evita incluir datos sensibles de terceros (teléfonos o direcciones privadas)."
                  className={editorialInputClass}
                  required={mediaType === 'text'}
                />
                <p className="text-[11px] font-tabular text-[var(--editorial-muted)] text-right">
                  {textBody.length} / 2400
                </p>
              </div>

              {/* Opción de anonimato */}
              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={!publishName}
                    onChange={(e) => {
                      const anon = e.target.checked;
                      setPublishName(!anon);
                      if (anon) setAuthorName('');
                    }}
                    className="mt-1 accent-[var(--editorial-primary)] w-4 h-4 shrink-0"
                  />
                  <span>
                    <strong className="font-display text-xs uppercase tracking-wider text-[var(--editorial-ink)] block">
                      No publicar mi nombre (testimonio anónimo)
                    </strong>
                    <span className="text-xs font-editorial text-[var(--editorial-muted)]">
                      Si marcas esta opción, tu nombre no se guarda ni se muestra públicamente; solo se publica el municipio y el testimonio aprobado.
                    </span>
                  </span>
                </label>

                {publishName && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="voice-author-name"
                      className="block font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]"
                    >
                      Nombre o seudónimo público *
                    </label>
                    <input
                      id="voice-author-name"
                      type="text"
                      maxLength={100}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Nombre o colectivo con el que deseas firmar"
                      className={editorialInputClass}
                      required={publishName}
                    />
                  </div>
                )}
              </div>

              {/* Consentimiento explícito y mecanismo de retiro */}
              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 accent-[var(--editorial-primary)] w-4 h-4 shrink-0"
                    required
                  />
                  <span className="font-editorial text-[var(--editorial-ink)] leading-relaxed">
                    Autorizo de manera voluntaria e informada (Ley 1581 de 2012) a la redacción a revisar y, de aprobarlo, publicar este testimonio en «Voces del territorio». Entiendo que <strong>nada se publica sin aprobación editorial</strong> y que puedo solicitar el retiro definitivo de mi testimonio en cualquier momento mediante mi código de referencia en{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/contacto')}
                      className="font-bold text-[var(--editorial-primary)] underline cursor-pointer"
                    >
                      Contacto y rectificaciones
                    </button>
                    .
                  </span>
                </label>
              </div>

              {formError && <EditorialNotice tone="error">{formError}</EditorialNotice>}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <EditorialButton
                  type="button"
                  variant="ghost"
                  onClick={() => setShowForm(false)}
                >
                  Cancelar
                </EditorialButton>
                <EditorialButton type="submit" variant="primary" size="lg" loading={submitting}>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Enviar testimonio para revisión</span>
                </EditorialButton>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Filtros por municipio del Tolima */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              active={selectedMunicipalityFilter === 'all'}
              onClick={() => setSelectedMunicipalityFilter('all')}
            >
              Todo el Tolima ({voices.length})
            </FilterChip>
            {quickMunicipalityChips.map((muni) => {
              const count = countsByMunicipality.get(muni) || 0;
              return (
                <FilterChip
                  key={muni}
                  active={selectedMunicipalityFilter === muni}
                  onClick={() =>
                    setSelectedMunicipalityFilter((prev) => (prev === muni ? 'all' : muni))
                  }
                >
                  {muni}
                  {count > 0 ? ` (${count})` : ''}
                </FilterChip>
              );
            })}
          </div>

          <select
            aria-label="Filtrar testimonios por cualquiera de los 47 municipios del Tolima"
            value={selectedMunicipalityFilter}
            onChange={(e) => setSelectedMunicipalityFilter(e.target.value)}
            className="px-3 py-2 min-h-[38px] rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-xs font-display font-bold uppercase text-[var(--editorial-ink)] focus:outline-none focus:border-[var(--editorial-primary)]"
          >
            <option value="all">Todos los 47 municipios</option>
            {TOLIMA_MUNICIPALITIES.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name} ({countsByMunicipality.get(m.name) || 0})
              </option>
            ))}
          </select>
        </div>

        {/* Listado de testimonios aprobados */}
        {loadingVoices ? (
          <div className="py-10 text-center text-sm text-[var(--editorial-muted)] font-editorial">
            Cargando testimonios del territorio...
          </div>
        ) : filteredVoices.length === 0 ? (
          <EmptyState
            icon={<Mic className="w-6 h-6" aria-hidden="true" />}
            kicker="Voces del territorio"
            title={
              selectedMunicipalityFilter === 'all'
                ? 'Aún no hay testimonios publicados'
                : `Sin testimonios aprobados aún en ${selectedMunicipalityFilter}`
            }
            description="Los testimonios enviados por lectoras y lectores de Flandes y los demás municipios del Tolima aparecerán aquí únicamente tras la revisión y aprobación de la redacción."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <EditorialButton
                  variant="primary"
                  onClick={() => {
                    if (selectedMunicipalityFilter !== 'all') {
                      setMunicipality(selectedMunicipalityFilter);
                    }
                    setShowForm(true);
                  }}
                >
                  <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                  <span>Enviar primer testimonio</span>
                </EditorialButton>
                {selectedMunicipalityFilter !== 'all' && (
                  <EditorialButton
                    variant="secondary"
                    onClick={() => setSelectedMunicipalityFilter('all')}
                  >
                    Ver todos los municipios
                  </EditorialButton>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredVoices.map((voice) => {
              const safeAudio =
                voice.audioUrl && (voice.audioUrl.startsWith('data:audio/') ? voice.audioUrl : sanitizeExternalUrl(voice.audioUrl));
              const dateIso = toDate(voice.reviewedAt || voice.createdAt).toISOString().slice(0, 10);
              return (
                <article
                  key={voice.id}
                  className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--editorial-primary)]/50 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-display font-bold uppercase tracking-[0.14em]">
                      <span className="inline-flex items-center gap-1 text-[var(--editorial-primary)]">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{voice.municipality}</span>
                      </span>
                      <span className="font-tabular text-[var(--editorial-muted)]">
                        {formatIsoDateEs(dateIso)}
                      </span>
                    </div>

                    {voice.title && (
                      <h3 className="font-display text-lg font-extrabold uppercase tracking-tight leading-snug text-[var(--editorial-ink)]">
                        {voice.title}
                      </h3>
                    )}

                    {voice.format === 'audio' && safeAudio && (
                      <div className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3 space-y-1.5">
                        <p className="inline-flex items-center gap-1.5 font-display text-[10px] font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            Testimonio en audio
                            {voice.audioDurationSec ? ` · ${formatSeconds(voice.audioDurationSec)}` : ''}
                          </span>
                        </p>
                        <audio controls preload="none" src={safeAudio} className="w-full h-9" />
                      </div>
                    )}

                    {voice.bodyText && (
                      <p className="font-editorial text-sm text-[var(--editorial-ink)]/90 leading-relaxed whitespace-pre-line">
                        {voice.bodyText}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--editorial-border)] flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                      {!voice.publishName && <UserX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                      <span>
                        {voice.publishName && voice.authorName
                          ? voice.authorName
                          : 'Testimonio anónimo'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/contacto')}
                      className="font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                    >
                      Solicitar retiro
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
