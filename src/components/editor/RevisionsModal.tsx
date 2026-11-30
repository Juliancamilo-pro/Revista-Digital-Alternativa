import React from 'react';
import { Cloud, HardDrive, History, RotateCcw, Save } from 'lucide-react';
import { ContentBlock } from '../../types/editorial';
import { formatDateEs } from '../../lib/utils';
import { EditorialModal, EditorialNotice } from '../ui/EditorialPrimitives';

export interface RevisionItem {
  id: string;
  savedAt: string;
  label: string;
  savedByName?: string;
  source: 'cloud' | 'local';
  title: string;
  subtitle?: string;
  blocks: ContentBlock[];
}

interface RevisionsModalProps {
  open: boolean;
  onClose: () => void;
  postId?: string;
  revisions: RevisionItem[];
  savingRevision: boolean;
  onCreateSnapshot: () => void;
  onRestoreRevision: (rev: RevisionItem) => void;
}

export const RevisionsModal: React.FC<RevisionsModalProps> = ({
  open,
  onClose,
  postId,
  revisions,
  savingRevision,
  onCreateSnapshot,
  onRestoreRevision,
}) => {
  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      kicker={postId ? 'Historial sincronizado en Firestore y respaldo local' : 'Respaldo local del borrador'}
      title="Historial de revisiones"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--editorial-muted)]">
            Guarda puntos de control antes de reestructurar bloques largos. Las notas ya creadas sincronizan revisiones en la nube ({postId ? 'activo' : 'al guardar el primer borrador'}).
          </p>
          <button
            type="button"
            disabled={savingRevision}
            onClick={onCreateSnapshot}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{savingRevision ? 'Guardando...' : 'Guardar punto de control'}</span>
          </button>
        </div>

        {revisions.length === 0 ? (
          <EditorialNotice tone="info">
            Todavía no hay revisiones guardadas para esta publicación. Crea una manualmente o presiona <strong>Ctrl+S</strong> mientras editas.
          </EditorialNotice>
        ) : (
          <ul className="divide-y divide-[var(--editorial-border)] border border-[var(--editorial-border)] rounded-xl overflow-hidden bg-[var(--editorial-paper)]">
            {revisions.map((rev) => (
              <li key={`${rev.source}_${rev.id}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                    <span className="inline-flex items-center gap-1 text-[var(--editorial-primary)]">
                      {rev.source === 'cloud' ? (
                        <Cloud className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <HardDrive className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>{rev.source === 'cloud' ? 'Nube' : 'Local'}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{rev.label}</span>
                    {rev.savedByName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{rev.savedByName}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-tabular">{formatDateEs(rev.savedAt, true)}</span>
                  </div>
                  <p className="font-semibold text-sm text-[var(--editorial-ink)] truncate">
                    {rev.title || '(Sin título)'}
                  </p>
                  <p className="text-xs text-[var(--editorial-muted)] font-tabular">
                    {rev.blocks.length} bloque{rev.blocks.length === 1 ? '' : 's'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRestoreRevision(rev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] hover:text-[var(--editorial-primary)] font-display text-xs font-bold uppercase cursor-pointer transition-colors shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restaurar versión</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-2 text-[11px] text-[var(--editorial-muted)]">
          <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Al restaurar una revisión se actualizan título, subtítulo y bloques en el editor; luego puedes revisar y guardar la nota.</span>
        </div>
      </div>
    </EditorialModal>
  );
};
