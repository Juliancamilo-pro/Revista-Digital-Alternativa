import React, { useState } from 'react';
import { Gauge } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';

type DecisionAnswer =
  | { type: 'noul'; noul: number; confidence: number }
  | { type: 'choice'; choice: string; probabilities: Record<string, number>; confidence: number }
  | {
      type: 'score';
      score: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
      confidence: number;
    };

const PRESETS = [
  {
    id: 'nota_editorial',
    label: 'Revisión de nota',
    placeholder: 'Pega un borrador, titular o párrafo para evaluar si contiene hechos verificables, si requiere contraparte y qué mesa le corresponde...',
  },
  {
    id: 'moderacion_comentario',
    label: 'Moderación de comentario',
    placeholder: 'Pega el comentario de un lector para distinguir crítica ciudadana legítima de spam o agresión personal...',
  },
  {
    id: 'prioridad_pista',
    label: 'Prioridad de pista',
    placeholder: 'Pega el mensaje recibido en el buzón para medir interés público, señales de evidencia y urgencia editorial...',
  },
];

const CHOICE_LABELS: Record<string, string> = {
  investigacion: 'Investigación',
  la_otra_version: 'La otra versión',
  cronica_territorial: 'Crónica territorial',
  opinion: 'Opinión',
  other: 'Otra sección',
  approved: 'Aprobar para debate',
  review: 'Revisión humana',
  hidden: 'Ocultar',
  spam: 'Marcar como spam',
  expediente_nuevo: 'Abrir expediente',
  verificacion_rapida: 'Verificación rápida',
  voces_territorio: 'Voces del territorio',
  archivo_general: 'Archivo general',
};

export const DecisionEvaluatorPanel: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [preset, setPreset] = useState(PRESETS[0].id);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    labels: Record<string, string>;
    answers: Record<string, DecisionAnswer>;
  } | null>(null);

  const activePreset = PRESETS.find((p) => p.id === preset) || PRESETS[0];

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || loading) return;

    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) throw new Error('Inicia sesión para ejecutar la evaluación.');
      const res = await fetch('/api/ai/decisions/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ preset, text: clean }),
      });
      const data = (await res.json()) as {
        labels?: Record<string, string>;
        answers?: Record<string, DecisionAnswer>;
        error?: string;
      };
      if (!res.ok || !data.answers) {
        throw new Error(data.error || 'No se pudo completar la evaluación.');
      }
      setResult({ labels: data.labels || {}, answers: data.answers });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al evaluar el texto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 pb-4 border-b border-[var(--editorial-border)]">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPreset(p.id);
              setResult(null);
              setError(null);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-display font-semibold tracking-[0.03em] cursor-pointer transition-colors ${
              preset === p.id
                ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)]'
                : 'bg-transparent text-[var(--editorial-muted)] border-[var(--editorial-border)] hover:border-[var(--editorial-ink)]/50 hover:text-[var(--editorial-ink)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleEvaluate} className="space-y-3">
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={activePreset.placeholder}
          className={`${editorialInputClass} resize-y`}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-editorial text-[var(--editorial-muted)]">
            Evaluación calibrada instantánea (sí/no, categoría y puntaje de rúbrica) con <code>gemini-decision-2</code>.
          </p>
          <EditorialButton type="submit" variant="primary" loading={loading} disabled={!text.trim()}>
            <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Evaluar</span>
          </EditorialButton>
        </div>
      </form>

      {error && <EditorialNotice tone="error">{error}</EditorialNotice>}

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {Object.entries(result.answers).map(([key, answer]) => {
            const label = result.labels[key] || key;
            if (answer.type === 'noul') {
              const pct = Math.round(answer.noul * 100);
              return (
                <div
                  key={key}
                  className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[var(--editorial-ink)]">
                      {label}
                    </p>
                    <span className="font-tabular text-sm font-extrabold text-[var(--editorial-primary)] shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--editorial-border)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--editorial-primary)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-tabular text-[var(--editorial-muted)]">
                    Probabilidad «Sí»: {pct}% · Confianza: {Math.round(answer.confidence * 100)}%
                  </p>
                </div>
              );
            }

            if (answer.type === 'choice') {
              const sorted = Object.entries(answer.probabilities).sort(([, a], [, b]) => b - a);
              return (
                <div
                  key={key}
                  className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[var(--editorial-ink)]">
                      {label}
                    </p>
                    <span className="text-xs font-display font-bold text-[var(--editorial-primary)] shrink-0">
                      {CHOICE_LABELS[answer.choice] || answer.choice}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {sorted.slice(0, 4).map(([opt, prob]) => {
                      const pct = Math.round(prob * 100);
                      return (
                        <div key={opt} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[var(--editorial-ink)]">
                              {CHOICE_LABELS[opt] || opt}
                            </span>
                            <span className="font-tabular text-[var(--editorial-muted)]">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--editorial-border)] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                opt === answer.choice ? 'bg-[var(--editorial-ink)]' : 'bg-[var(--editorial-muted)]/40'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            const levels = Object.keys(answer.legend || {}).length || 4;
            const maxIdx = Math.max(1, levels - 1);
            const pct = Math.round((answer.score / maxIdx) * 100);
            const topKey = Object.entries(answer.probabilities || {}).sort(([, a], [, b]) => b - a)[0]?.[0];
            return (
              <div
                key={key}
                className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[var(--editorial-ink)]">
                    {label}
                  </p>
                  <span className="font-tabular text-sm font-extrabold text-[var(--editorial-ink)] shrink-0">
                    {answer.score.toFixed(2)} / {maxIdx}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--editorial-border)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--editorial-ink)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {topKey && answer.legend[topKey] && (
                  <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-snug">
                    {answer.legend[topKey]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
