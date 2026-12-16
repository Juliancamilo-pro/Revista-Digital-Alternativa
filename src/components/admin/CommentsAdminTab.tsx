import React, { useEffect, useMemo, useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, EyeOff, MessageSquare, Search, Sparkles, Trash2 } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { formatDateEs, generateId } from '../../lib/utils';
import { BlockedCommenter, CommentItem, SiteConfig } from '../../types/editorial';
import {
  EditorialButton,
  EditorialStatCard,
  EmptyState,
  FilterChip,
  editorialInputClass,
} from '../ui/EditorialPrimitives';

type CommentFilterMode = 'all' | 'pending' | 'reported' | 'approved' | 'hidden';

interface CommentsAdminTabProps {
  allComments: CommentItem[];
  blockedList: BlockedCommenter[];
  cfgDraft: SiteConfig;
  setCfgDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  adminUid: string;
  adminActorName: string;
  initialFilter?: CommentFilterMode;
  onSaveConfig: (next: SiteConfig, msg: string, logAction?: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onAiModerateComment?: (comment: CommentItem) => Promise<{
    label: string;
    reason: string;
    suggestedAction?: 'approved' | 'hidden' | 'spam';
  } | null>;
}

export const CommentsAdminTab: React.FC<CommentsAdminTabProps> = ({
  allComments,
  blockedList,
  cfgDraft,
  setCfgDraft,
  adminUid,
  adminActorName,
  initialFilter = 'all',
  onSaveConfig,
  onNotify,
  onAiModerateComment,
}) => {
  const [blockedWordsInput, setBlockedWordsInput] = useState((cfgDraft.blockedWords || []).join(', '));
  const [statusFilter, setStatusFilter] = useState<CommentFilterMode>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiResults, setAiResults] = useState<
    Record<string, { loading?: boolean; label?: string; reason?: string }>
  >({});

  useEffect(() => {
    setStatusFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    setBlockedWordsInput((cfgDraft.blockedWords || []).join(', '));
  }, [cfgDraft.blockedWords]);

  const pendingCount = allComments.filter((c) => c.status === 'pending').length;
  const reportedCount = allComments.filter((c) => (c.reportCount || 0) > 0).length;
  const approvedCount = allComments.filter((c) => c.status === 'approved').length;
  const hiddenCount = allComments.filter((c) => c.status === 'hidden' || c.status === 'spam').length;

  const filteredComments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allComments.filter((c) => {
      if (statusFilter === 'pending' && c.status !== 'pending') return false;
      if (statusFilter === 'reported' && (c.reportCount || 0) <= 0) return false;
      if (statusFilter === 'approved' && c.status !== 'approved') return false;
      if (statusFilter === 'hidden' && c.status !== 'hidden' && c.status !== 'spam') return false;
      if (!q) return true;
      return `${c.authorName} ${c.postTitle} ${c.text}`.toLowerCase().includes(q);
    });
  }, [allComments, statusFilter, searchQuery]);

  const handleAnalyzeComment = async (c: CommentItem) => {
    if (!onAiModerateComment) return;
    setAiResults((prev) => ({ ...prev, [c.id]: { loading: true } }));
    try {
      const res = await onAiModerateComment(c);
      if (res) {
        setAiResults((prev) => ({ ...prev, [c.id]: { loading: false, label: res.label, reason: res.reason } }));
      } else {
        setAiResults((prev) => ({
          ...prev,
          [c.id]: { loading: false, label: 'No disponible', reason: 'Servicio de IA no configurado en el servidor.' },
        }));
      }
    } catch {
      setAiResults((prev) => ({
        ...prev,
        [c.id]: { loading: false, label: 'Error', reason: 'No se pudo analizar este comentario.' },
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Bar de moderación */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <EditorialStatCard
          label="Pendientes"
          value={pendingCount}
          accent={pendingCount > 0}
          active={statusFilter === 'pending'}
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
        />
        <EditorialStatCard
          label="Reportados"
          value={reportedCount}
          active={statusFilter === 'reported'}
          onClick={() => setStatusFilter(statusFilter === 'reported' ? 'all' : 'reported')}
        />
        <EditorialStatCard
          label="Aprobados"
          value={approvedCount}
          active={statusFilter === 'approved'}
          onClick={() => setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved')}
        />
        <EditorialStatCard label="Bloqueados" value={blockedList.length} />
      </div>

      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Modo de moderación</label>
          <select
            value={cfgDraft.commentModerationMode}
            onChange={(e) =>
              setCfgDraft({
                ...cfgDraft,
                commentModerationMode: e.target.value as 'pre' | 'post',
              })
            }
            className={editorialInputClass}
          >
            <option value="post">Posterior (se publica y se revisa)</option>
            <option value="pre">Previa (espera aprobación)</option>
          </select>
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">
            Palabras bloqueadas (separadas por coma)
          </label>
          <input
            type="text"
            value={blockedWordsInput}
            onChange={(e) => setBlockedWordsInput(e.target.value)}
            className={editorialInputClass}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase cursor-pointer">
            <input
              type="checkbox"
              checked={cfgDraft.allowAnonymousComments}
              onChange={(e) =>
                setCfgDraft({ ...cfgDraft, allowAnonymousComments: e.target.checked })
              }
            />
            <span>Permitir anónimos</span>
          </label>
          <EditorialButton
            onClick={() =>
              onSaveConfig(
                {
                  ...cfgDraft,
                  blockedWords: blockedWordsInput
                    .split(',')
                    .map((w) => w.trim())
                    .filter(Boolean),
                },
                'Reglas de moderación guardadas.',
                'Reglas de comentarios actualizadas'
              )
            }
          >
            Guardar reglas
          </EditorialButton>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `Todos (${allComments.length})`],
              ['pending', `Pendientes (${pendingCount})`],
              ['reported', `Reportados (${reportedCount})`],
              ['approved', `Aprobados (${approvedCount})`],
              ['hidden', `Ocultos (${hiddenCount})`],
            ] as Array<[CommentFilterMode, string]>
          ).map(([mode, label]) => (
            <FilterChip key={mode} active={statusFilter === mode} onClick={() => setStatusFilter(mode)}>
              {label}
            </FilterChip>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar comentario, nota o lector..."
            aria-label="Buscar comentarios"
            className={`${editorialInputClass} !pl-10 min-h-[40px] py-2 text-xs`}
          />
        </div>
      </div>

      {filteredComments.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" aria-hidden="true" />}
          title={allComments.length === 0 ? 'Sin comentarios registrados' : 'Sin coincidencias en moderación'}
          description={
            allComments.length === 0
              ? 'Los comentarios de lectores en tus artículos aparecerán aquí para moderación.'
              : 'Prueba otro filtro o limpia el término de búsqueda.'
          }
          action={
            allComments.length > 0 ? (
              <EditorialButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
              >
                Ver todos los comentarios
              </EditorialButton>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredComments.map((c) => {
            const ai = aiResults[c.id];
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2 hover:border-[var(--editorial-muted)]/60 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-[var(--editorial-muted)]">
                      <strong className="text-[var(--editorial-ink)]">{c.authorName}</strong> en{' '}
                      <em>{c.postTitle}</em> · <span className="font-tabular">{formatDateEs(c.createdAt)}</span> · Estado:{' '}
                      <strong className="uppercase">{c.status}</strong> · Reportes:{' '}
                      <span className="font-tabular">{c.reportCount || 0}</span>
                    </p>
                    <p className="text-sm text-[var(--editorial-ink)] leading-relaxed">{c.text}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-display font-bold uppercase shrink-0">
                    {onAiModerateComment && (
                      <button
                        type="button"
                        disabled={ai?.loading}
                        onClick={() => handleAnalyzeComment(c)}
                        className="px-3 py-1.5 rounded-full border border-[var(--editorial-primary)]/40 text-[var(--editorial-primary)] cursor-pointer inline-flex items-center gap-1 hover:bg-[var(--editorial-primary)]/10"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>{ai?.loading ? 'Analizando...' : 'Evaluar con IA'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'comments', c.id), {
                            status: 'approved',
                            updatedAt: serverTimestamp(),
                          });
                        } catch {
                          onNotify('No se pudo aprobar el comentario.');
                        }
                      }}
                      className="px-3 py-1.5 rounded-full border border-emerald-600/40 text-emerald-700 dark:text-emerald-300 cursor-pointer inline-flex items-center gap-1 hover:bg-emerald-500/10"
                    >
                      <Check className="w-3 h-3" aria-hidden="true" /> Aprobar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'comments', c.id), {
                            status: 'hidden',
                            updatedAt: serverTimestamp(),
                          });
                        } catch {
                          onNotify('No se pudo ocultar el comentario.');
                        }
                      }}
                      className="px-3 py-1.5 rounded-full border border-[var(--editorial-border)] cursor-pointer inline-flex items-center gap-1 hover:bg-[var(--editorial-surface-subtle)]"
                    >
                      <EyeOff className="w-3 h-3" aria-hidden="true" /> Ocultar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const bid = generateId('blkuser');
                          await setDoc(doc(db, 'blocked_commenters', bid), {
                            id: bid,
                            ...(c.authorId ? { targetUid: c.authorId } : {}),
                            targetName: (c.authorName || 'Usuario').slice(0, 120),
                            reason: 'Bloqueado desde moderación',
                            createdAt: serverTimestamp(),
                          });
                          if (c.authorId) {
                            await setDoc(doc(db, 'blocked_commenters_uids', c.authorId), {
                              uid: c.authorId,
                              targetName: (c.authorName || 'Usuario').slice(0, 120),
                              createdAt: serverTimestamp(),
                            });
                          }
                          await updateDoc(doc(db, 'comments', c.id), {
                            status: 'spam',
                            updatedAt: serverTimestamp(),
                          });
                          await logAdminActivity(
                            adminUid,
                            adminActorName,
                            'Usuario bloqueado en comentarios',
                            `Usuario: ${c.authorName}`
                          );
                          onNotify(`Usuario "${c.authorName}" bloqueado.`);
                        } catch {
                          onNotify('No se pudo bloquear al usuario.');
                        }
                      }}
                      className="px-3 py-1.5 rounded-full border border-amber-600/50 text-amber-700 dark:text-amber-300 cursor-pointer hover:bg-amber-500/10"
                    >
                      Bloquear usuario
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar comentario"
                      onClick={async () => {
                        try {
                          await deleteDoc(doc(db, 'comments', c.id));
                        } catch {
                          onNotify('No se pudo eliminar el comentario.');
                        }
                      }}
                      className="p-2 rounded-full text-red-600 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {ai && !ai.loading && (
                  <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] px-3 py-2 text-xs">
                    <span className="font-display font-bold uppercase text-[var(--editorial-primary)] mr-2">
                      Sugerencia asistida por IA (revisión editorial requerida): {ai.label}
                    </span>
                    <span className="text-[var(--editorial-muted)]">{ai.reason}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {blockedList.length > 0 && (
        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2">
          <h3 className="font-display text-sm font-bold uppercase">
            Usuarios bloqueados ({blockedList.length})
          </h3>
          <div className="flex flex-wrap gap-3 text-xs">
            {blockedList.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={async () => {
                  try {
                    await deleteDoc(doc(db, 'blocked_commenters', b.id));
                    if (b.targetUid) {
                      await deleteDoc(doc(db, 'blocked_commenters_uids', b.targetUid)).catch(
                        () => undefined
                      );
                    }
                    onNotify(`Usuario "${b.targetName}" desbloqueado.`);
                  } catch {
                    onNotify('No se pudo desbloquear al usuario.');
                  }
                }}
                className="underline hover:text-emerald-600 cursor-pointer"
              >
                {b.targetName} (Desbloquear)
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
