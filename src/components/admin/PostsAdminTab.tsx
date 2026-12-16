import React, { useEffect, useMemo, useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { Copy, FileText, Pin, Plus, RefreshCw, Search } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { runIdempotentPostsMigration } from '../../lib/postMigration';
import { isTimestampLike } from '../../lib/postValidation';
import { buildCleanDuplicatePostPayload, formatDateEs, generateId, toDate } from '../../lib/utils';
import { Category, Post, PostStatus } from '../../types/editorial';
import { EditorialButton, EmptyState, FilterChip, editorialInputClass } from '../ui/EditorialPrimitives';

const POST_STATUS_META: Record<PostStatus, { label: string; badgeClass: string }> = {
  published: {
    label: 'Publicada',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  in_review: {
    label: 'En revisión',
    badgeClass: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35',
  },
  scheduled: {
    label: 'Programada',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  draft: {
    label: 'Borrador',
    badgeClass: 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)] border-[var(--editorial-border)]',
  },
  unpublished: {
    label: 'Despublicada',
    badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30',
  },
};

interface PostsAdminTabProps {
  allPostsForAdmin: Post[];
  categories: Category[];
  adminUid: string;
  adminActorName: string;
  initialStatusFilter?: 'all' | PostStatus;
  onEditPost: (post: Post | null) => void;
  onNavigate: (path: string) => void;
  onNotify: (msg: string) => void;
}

export const PostsAdminTab: React.FC<PostsAdminTabProps> = ({
  allPostsForAdmin,
  categories,
  adminUid,
  adminActorName,
  initialStatusFilter = 'all',
  onEditPost,
  onNavigate,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | PostStatus>(initialStatusFilter);
  const [postSearch, setPostSearch] = useState('');
  const [migratingPosts, setMigratingPosts] = useState(false);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | PostStatus, number> = {
      all: allPostsForAdmin.length,
      published: 0,
      in_review: 0,
      scheduled: 0,
      draft: 0,
      unpublished: 0,
    };
    for (const p of allPostsForAdmin) {
      if (p.status in counts) {
        counts[p.status] += 1;
      }
    }
    return counts;
  }, [allPostsForAdmin]);

  const filteredAdminPosts = useMemo(() => {
    const q = postSearch.trim().toLowerCase();
    return allPostsForAdmin.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [allPostsForAdmin, statusFilter, postSearch]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'published', 'in_review', 'scheduled', 'draft', 'unpublished'] as const).map((st) => (
              <FilterChip key={st} active={statusFilter === st} onClick={() => setStatusFilter(st)}>
                <span>{st === 'all' ? 'Todas' : POST_STATUS_META[st].label}</span>
                <span className="font-tabular opacity-75">({statusCounts[st]})</span>
              </FilterChip>
            ))}
          </div>

          <EditorialButton
            variant="secondary"
            size="sm"
            disabled={migratingPosts}
            onClick={async () => {
              setMigratingPosts(true);
              try {
                const firstCat = categories[0];
                const report = await runIdempotentPostsMigration(adminUid, adminActorName, {
                  force: true,
                  fallbackCategory: firstCat
                    ? { id: firstCat.id, name: firstCat.name, slug: firstCat.slug }
                    : undefined,
                });
                if (report.failedIds.length > 0) {
                  onNotify(
                    `Revisadas ${report.checkedCount}: ${report.migratedCount} normalizadas, ${report.skippedCount} conformes, ${report.failedIds.length} con error.`
                  );
                } else if (report.migratedCount === 0) {
                  onNotify(
                    `Todas las publicaciones (${report.checkedCount}) ya cumplen con las reglas de Firestore.`
                  );
                } else {
                  onNotify(
                    `Normalización completa: ${report.migratedCount} publicaciones actualizadas (${report.skippedCount} ya conformes).`
                  );
                }
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Error al normalizar publicaciones antiguas.');
              } finally {
                setMigratingPosts(false);
              }
            }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${migratingPosts ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{migratingPosts ? 'Normalizando...' : 'Normalizar antiguas'}</span>
          </EditorialButton>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={postSearch}
            onChange={(e) => setPostSearch(e.target.value)}
            placeholder="Buscar por titular, autor o categoría..."
            aria-label="Buscar publicaciones"
            className={`${editorialInputClass} pl-10`}
          />
        </div>
      </div>

      {filteredAdminPosts.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" aria-hidden="true" />}
          title="Sin publicaciones en esta vista"
          description="Ajusta el filtro de estado o búsqueda, o crea una nueva nota editorial."
          action={
            <EditorialButton onClick={() => onEditPost(null)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Crear publicación</span>
            </EditorialButton>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] font-display text-[11px] uppercase tracking-wider text-[var(--editorial-muted)]">
              <tr>
                <th className="px-4 py-3">Titular</th>
                <th className="px-4 py-3">Autor / Medio</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Lecturas</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--editorial-border)]">
              {filteredAdminPosts.map((p) => {
                const meta = POST_STATUS_META[p.status] || POST_STATUS_META.draft;
                return (
                  <tr key={p.id} className="hover:bg-[var(--editorial-surface-subtle)]/55 transition-colors">
                    <td className="px-4 py-3 font-semibold max-w-xs space-y-0.5">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/articulo/${p.slug}`)}
                        className="text-left hover:text-[var(--editorial-primary)] cursor-pointer transition-colors block leading-snug"
                      >
                        {p.title}
                      </button>
                      <p className="text-[11px] font-normal text-[var(--editorial-muted)] font-tabular">
                        {p.type} · {formatDateEs(p.publishedAt || p.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.authorName}</td>
                    <td className="px-4 py-3 text-xs text-[var(--editorial-muted)]">{p.categoryName}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-display text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {p.pinnedInFeed && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-display font-bold uppercase text-[var(--editorial-primary)]">
                            <Pin className="w-3 h-3" aria-hidden="true" /> Fijada
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-tabular">{p.viewCount || 0}</td>
                    <td className="px-4 py-3 text-right space-x-2.5 whitespace-nowrap text-xs font-display font-bold uppercase">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const nextPinned = !p.pinnedInFeed;
                            await updateDoc(doc(db, 'posts', p.id), {
                              pinnedInFeed: nextPinned,
                              updatedAt: serverTimestamp(),
                            });
                            onNotify(nextPinned ? 'Nota fijada en la parte superior.' : 'Nota desfijada.');
                          } catch {
                            onNotify('No se pudo actualizar el fijado.');
                          }
                        }}
                        className={`inline-flex items-center gap-0.5 hover:underline cursor-pointer ${
                          p.pinnedInFeed ? 'text-[var(--editorial-primary)]' : 'text-[var(--editorial-muted)]'
                        }`}
                      >
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        <span>{p.pinnedInFeed ? 'Desfijar' : 'Fijar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const nextStatus = p.status === 'published' ? 'unpublished' : 'published';
                            const safePublishedAt = p.publishedAt
                              ? isTimestampLike(p.publishedAt)
                                ? p.publishedAt
                                : Timestamp.fromDate(toDate(p.publishedAt))
                              : serverTimestamp();
                            await updateDoc(doc(db, 'posts', p.id), {
                              status: nextStatus,
                              ...(nextStatus === 'published' ? { publishedAt: safePublishedAt } : {}),
                              updatedAt: serverTimestamp(),
                            });
                            await logAdminActivity(
                              adminUid,
                              adminActorName,
                              nextStatus === 'published' ? 'Publicación aprobada/publicada' : 'Publicación despublicada',
                              `Nota: "${p.title}"`
                            );
                            onNotify(nextStatus === 'published' ? 'Publicación publicada.' : 'Publicación despublicada.');
                          } catch {
                            onNotify('No se pudo actualizar el estado de la publicación.');
                          }
                        }}
                        className="text-[var(--editorial-primary)] hover:underline cursor-pointer"
                      >
                        {p.status === 'published' ? 'Despublicar' : 'Publicar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPost(p)}
                        className="hover:underline cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const newId = generateId('post');
                            const payload = buildCleanDuplicatePostPayload(p, newId, {
                              createdAt: serverTimestamp(),
                              updatedAt: serverTimestamp(),
                            });
                            await setDoc(doc(db, 'posts', newId), payload);
                            onNotify('Borrador duplicado creado.');
                          } catch {
                            onNotify('No se pudo duplicar la publicación.');
                          }
                        }}
                        className="inline-flex items-center gap-0.5 text-[var(--editorial-muted)] hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Duplicar</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteDoc(doc(db, 'posts', p.id));
                            await logAdminActivity(
                              adminUid,
                              adminActorName,
                              'Publicación eliminada',
                              `Eliminada: "${p.title}"`
                            );
                            onNotify('Publicación eliminada.');
                          } catch {
                            onNotify('No se pudo eliminar la publicación.');
                          }
                        }}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
