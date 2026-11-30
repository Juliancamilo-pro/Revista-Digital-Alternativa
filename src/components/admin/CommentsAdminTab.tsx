import React, { useEffect, useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, EyeOff, MessageSquare, Sparkles, Trash2 } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { generateId } from '../../lib/utils';
import { BlockedCommenter, CommentItem, SiteConfig } from '../../types/editorial';
import {
  EditorialButton,
  EditorialStatCard,
  EmptyState,
  editorialInputClass,
} from '../ui/EditorialPrimitives';

interface CommentsAdminTabProps {
  allComments: CommentItem[];
  blockedList: BlockedCommenter[];
  cfgDraft: SiteConfig;
  setCfgDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  adminUid: string;
  adminActorName: string;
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
  onSaveConfig,
  onNotify,
  onAiModerateComment,
}) => {
  const [blockedWordsInput, setBlockedWordsInput] = useState((cfgDraft.blockedWords || []).join(', '));
  const [aiResults, setAiResults] = useState<
    Record<string, { loading?: boolean; label?: string; reason?: string }>
  >({});

  useEffect(() => {
    setBlockedWordsInput((cfgDraft.blockedWords || []).join(', '));
  }, [cfgDraft.blockedWords]);

  const pendingCount = allComments.filter((c) => c.status === 'pending').length;
  const reportedCount = allComments.filter((c) => (c.reportCount || 0) > 0).length;
  const approvedCount = allComments.filter((c) => c.status === 'approved').length;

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
        <EditorialStatCard label="Pendientes" value={pendingCount} accent={pendingCount > 0} />
        <EditorialStatCard label="Reportados" value={reportedCount} />
        <EditorialStatCard label="Aprobados" value={approvedCount} />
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

      {allComments.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" aria-hidden="true" />}
          title="Sin comentarios registrados"
          description="Los comentarios de lectores en tus artículos aparecerán aquí para moderación."
        />
      ) : (
        <div className="space-y-2.5">
          {allComments.map((c) => {
            const ai = aiResults[c.id];
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[var(--editorial-muted)]">
                      <strong className="text-[var(--editorial-ink)]">{c.authorName}</strong> en{' '}
                      <em>{c.postTitle}</em> · Estado: <strong>{c.status}</strong> · Reportes:{' '}
                      <span className="font-tabular">{c.reportCount || 0}</span>
                    </p>
                    <p className="text-sm">{c.text}</p>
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
