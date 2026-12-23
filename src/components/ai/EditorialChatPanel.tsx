import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  model?: string;
}

const ROLE_PRESETS = [
  {
    id: 'editor_jefe',
    label: 'Editor jefe',
    hint: 'Titulares, enfoque y rigor editorial',
    starter: 'Propón 3 ángulos periodísticos distintos para investigar el impacto del presupuesto municipal en vías rurales de Flandes, Tolima.',
  },
  {
    id: 'verificador',
    label: 'Verificador de fuentes',
    hint: 'Rastrea afirmaciones y vacíos probatorios',
    starter: 'Revisa este borrador de afirmación y dime qué pruebas oficiales debo pedir antes de publicarla: [pega aquí el texto].',
  },
  {
    id: 'cronista',
    label: 'Cronista',
    hint: 'Leads, estructura narrativa y estilo',
    starter: 'Ayúdame a mejorar el primer párrafo de esta crónica para que tenga más fuerza informativa sin exagerar.',
  },
  {
    id: 'analista',
    label: 'Analista de datos',
    hint: 'Derechos de petición y tablas claras',
    starter: 'Redacta un borrador breve de derecho de petición para solicitar copias de contratos de obra pública recientes a una alcaldía.',
  },
];

const MODELS = [
  { id: 'gemini-helium', label: 'Helium · Equilibrado' },
  { id: 'gemini-4-hydrogen', label: 'Hydrogen · Editorial' },
  { id: 'gemini-3.5-flash-lite', label: 'Flash Lite · Rápido' },
];

export const EditorialChatPanel: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [role, setRole] = useState(ROLE_PRESETS[0].id);
  const [model, setModel] = useState('gemini-helium');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const activePreset = ROLE_PRESETS.find((r) => r.id === role) || ROLE_PRESETS[0];

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) {
        throw new Error('Inicia sesión para consultar el asistente editorial.');
      }
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model,
          role,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as { reply?: string; model?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'No se pudo obtener respuesta.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          model: data.model || model,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al comunicarse con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--editorial-border)]">
        <div className="flex flex-wrap gap-2">
          {ROLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setRole(preset.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-display font-semibold tracking-[0.03em] cursor-pointer transition-colors ${
                role === preset.id
                  ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)]'
                  : 'bg-transparent text-[var(--editorial-muted)] border-[var(--editorial-border)] hover:border-[var(--editorial-ink)]/50 hover:text-[var(--editorial-ink)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Seleccionar modelo"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-xs font-display font-semibold text-[var(--editorial-ink)] focus:outline-none focus:border-[var(--editorial-ink)]"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          {messages.length > 0 && (
            <EditorialButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              aria-label="Limpiar conversación"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Limpiar</span>
            </EditorialButton>
          )}
        </div>
      </div>

      {/* Historial de mensajes */}
      <div className="min-h-[300px] max-h-[480px] overflow-y-auto rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-4 sm:p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center space-y-4 py-6">
            <div className="space-y-1 max-w-md">
              <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-[var(--editorial-ink)]">
                Rol activo: {activePreset.label}
              </p>
              <p className="text-sm font-editorial text-[var(--editorial-muted)]">
                {activePreset.hint}. La conversación no se almacena en servidores externos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInput(activePreset.starter)}
              className="max-w-lg text-left px-4 py-3 rounded-lg border border-[var(--editorial-border)] hover:border-[var(--editorial-ink)]/50 bg-[var(--editorial-surface)] text-xs font-editorial text-[var(--editorial-ink)] cursor-pointer transition-colors"
            >
              Usar ejemplo: «{activePreset.starter}»
            </button>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] font-editorial'
                    : 'border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] font-editorial'
                }`}
              >
                {m.text}
              </div>
              <div className="mt-1 flex items-center gap-2 px-1 text-[10px] font-display uppercase tracking-wider text-[var(--editorial-muted)]">
                <span>{m.role === 'user' ? 'Tú' : m.model || 'Asistente'}</span>
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(m.id, m.text)}
                    className="inline-flex items-center gap-1 hover:text-[var(--editorial-primary)] cursor-pointer"
                  >
                    {copiedId === m.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        {loading && (
          <p className="text-xs font-display uppercase tracking-widest text-[var(--editorial-muted)]">
            Redactando respuesta...
          </p>
        )}
        <div ref={endRef} />
      </div>

      {error && <EditorialNotice tone="error">{error}</EditorialNotice>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder="Escribe tu consulta editorial, borrador o pregunta de verificación..."
          className={`${editorialInputClass} flex-1 min-h-[60px] resize-y`}
        />
        <EditorialButton
          type="submit"
          variant="primary"
          loading={loading}
          disabled={!input.trim()}
          className="sm:self-end h-[46px]"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Enviar</span>
        </EditorialButton>
      </form>
    </div>
  );
};
