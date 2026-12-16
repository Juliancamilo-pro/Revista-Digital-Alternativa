import React from 'react';
import {
  Activity,
  CopyPlus,
  Eye,
  EyeOff,
  History,
  Sparkles,
  X,
} from 'lucide-react';
import { PostStatus } from '../../types/editorial';

interface EditorToolbarProps {
  isEditing: boolean;
  status: PostStatus;
  canDuplicate: boolean;
  duplicating: boolean;
  revisionsCount: number;
  showReadabilityPanel: boolean;
  showPreview: boolean;
  aiLoading?: boolean;
  onDuplicate: () => void;
  onOpenRevisions: () => void;
  onToggleReadability: () => void;
  onRequestAiAssist?: () => void;
  onTogglePreview: () => void;
  onCancel: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  isEditing,
  status,
  canDuplicate,
  duplicating,
  revisionsCount,
  showReadabilityPanel,
  showPreview,
  aiLoading = false,
  onDuplicate,
  onOpenRevisions,
  onToggleReadability,
  onRequestAiAssist,
  onTogglePreview,
  onCancel,
}) => {
  const statusLabel =
    status === 'published'
      ? 'Publicado'
      : status === 'in_review'
      ? 'En revisión'
      : status === 'scheduled'
      ? 'Programado'
      : status === 'unpublished'
      ? 'Despublicado'
      : 'Borrador';

  return (
    <div className="sticky top-2 z-20 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)]/95 backdrop-blur-md p-4 sm:px-5 sm:py-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold uppercase tracking-widest text-[var(--editorial-muted)]">
          <span className="text-[var(--editorial-primary)]">Taller editorial</span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--editorial-ink)]">{statusLabel}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">Atajos: Ctrl+S guardar · Alt+↑/↓ mover bloque · Ctrl+Shift+P vista previa</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight mt-0.5 text-[var(--editorial-ink)]">
          {isEditing ? 'Editar publicación' : 'Nueva publicación'}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canDuplicate && (
          <button
            type="button"
            disabled={duplicating}
            onClick={onDuplicate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)] font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
          >
            <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{duplicating ? 'Duplicando...' : 'Duplicar'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenRevisions}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)] font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
        >
          <History className="w-3.5 h-3.5 text-[var(--editorial-muted)]" aria-hidden="true" />
          <span>Revisiones ({revisionsCount})</span>
        </button>

        <button
          type="button"
          onClick={onToggleReadability}
          aria-pressed={showReadabilityPanel}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap ${
            showReadabilityPanel
              ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)]/12 text-[var(--editorial-primary)] shadow-xs'
              : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)]'
          }`}
        >
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Legibilidad</span>
        </button>

        {onRequestAiAssist && (
          <button
            type="button"
            disabled={aiLoading}
            onClick={onRequestAiAssist}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)] font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>{aiLoading ? 'Analizando...' : 'Asistente IA'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onTogglePreview}
          aria-pressed={showPreview}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap ${
            showPreview
              ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] border-[var(--editorial-ink)] shadow-xs'
              : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)]'
          }`}
        >
          {showPreview ? (
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{showPreview ? 'Editar' : 'Vista previa'}</span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--editorial-border)] hover:border-red-600 text-[var(--editorial-muted)] hover:text-red-600 font-display text-xs font-bold uppercase cursor-pointer transition-all active:scale-[0.98] whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Cerrar</span>
        </button>
      </div>
    </div>
  );
};
