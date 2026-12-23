import React, { useRef, useState } from 'react';
import { Check, Copy, FileText, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';

const QUICK_PROMPTS = [
  'Resume los puntos principales en 5 viñetas claras y verificables.',
  'Extrae todas las cifras, montos en pesos, fechas, plazos y entidades nombradas en una lista ordenada.',
  'Identifica vacíos de información y sugiere 5 preguntas concretas para un derecho de petición.',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      const base64 = str.includes(',') ? str.split(',')[1] : str;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.pptx')) return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.txt')) return 'text/plain';
  return 'application/octet-stream';
}

export const DocumentAnalyzerPanel: React.FC = () => {
  const { firebaseUser } = useAuth();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || loading) return;
    setError(null);
    setAnalysis(null);

    if (selectedFile.size > 14 * 1024 * 1024) {
      setError('El archivo supera el límite máximo de 14 MB.');
      return;
    }

    setLoading(true);
    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : null;
      if (!token) throw new Error('Inicia sesión para analizar documentos.');
      const base64Data = await fileToBase64(selectedFile);
      const mimeType = inferMimeType(selectedFile);
      const res = await fetch('/api/ai/analyze-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fileName: selectedFile.name,
          mimeType,
          base64Data,
          prompt: prompt.trim(),
        }),
      });
      const data = (await res.json()) as { analysis?: string; error?: string };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'No se pudo analizar el documento.');
      }
      setAnalysis(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el documento.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAnalyze} className="space-y-4">
        <div
          onClick={() => fileRef.current?.click()}
          className="rounded-lg border border-dashed border-[var(--editorial-border-strong)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-ink)] px-5 py-7 text-center cursor-pointer transition-colors space-y-2"
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.xlsx,.pptx,.txt,.csv,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setSelectedFile(f);
              setError(null);
              setAnalysis(null);
            }}
          />
          <Upload className="w-5 h-5 mx-auto text-[var(--editorial-primary)]" aria-hidden="true" />
          {selectedFile ? (
            <div className="space-y-0.5">
              <p className="font-display text-sm font-bold text-[var(--editorial-ink)]">
                {selectedFile.name}
              </p>
              <p className="text-xs font-tabular text-[var(--editorial-muted)]">
                {(selectedFile.size / 1024).toFixed(0)} KB · Haz clic para cambiar de archivo
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-[var(--editorial-ink)]">
                Sube un PDF, Word, Excel, PowerPoint, CSV o imagen
              </p>
              <p className="text-xs font-editorial text-[var(--editorial-muted)]">
                Máximo 14 MB · El archivo se analiza de forma temporal y no se almacena.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--editorial-muted)]">
            Atajos de análisis
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setPrompt(q)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-editorial text-left cursor-pointer transition-colors ${
                  prompt === q
                    ? 'border-[var(--editorial-ink)] bg-[var(--editorial-ink)] text-[var(--editorial-paper)]'
                    : 'border-[var(--editorial-border)] text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:border-[var(--editorial-ink)]/50'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--editorial-muted)]">
            Pregunta o instrucción sobre el documento
          </label>
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className={`${editorialInputClass} resize-y`}
          />
        </div>

        <div className="flex justify-end">
          <EditorialButton type="submit" variant="primary" loading={loading} disabled={!selectedFile}>
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Analizar documento</span>
          </EditorialButton>
        </div>
      </form>

      {error && <EditorialNotice tone="error">{error}</EditorialNotice>}

      {analysis && (
        <div className="rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--editorial-border)]">
            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
              Resultado del análisis
            </span>
            <EditorialButton variant="ghost" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar</span>
                </>
              )}
            </EditorialButton>
          </div>
          <div className="text-sm font-editorial leading-relaxed whitespace-pre-wrap text-[var(--editorial-ink)]">
            {analysis}
          </div>
        </div>
      )}
    </div>
  );
};
