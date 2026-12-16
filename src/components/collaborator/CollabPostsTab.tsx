import React, { useEffect, useMemo, useState } from 'react';
import { doc, deleteDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Clock, Copy, Edit3, EyeOff, FileEdit, Search } from 'lucide-react';
import { db } from '../../lib/firebase';
import { buildCleanDuplicatePostPayload, formatDateEs, generateId } from '../../lib/utils';
import { Post, PostStatus } from '../../types/editorial';
import { EditorialButton, EmptyState, FilterChip, editorialInputClass } from '../ui/EditorialPrimitives';

interface CollabPostsTabProps {
  myPosts: Post[];
  authorUid: string;
  initialStatusFilter?: 'all' | PostStatus;
  onEditPost: (post: Post | null) => void;
  onNavigate: (path: string) => void;
  onError: (msg: string) => void;
}

function renderPostStatusBadge(status: PostStatus) {
  const map: Record<PostStatus, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
    published: {
      label: 'Publicada',
      cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-600/30',
      Icon: CheckCircle2,
    },
    in_review: {
      label: 'En revisión',
      cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
      Icon: Clock,
    },
    draft: {
      label: 'Borrador',
      cls: 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)] border-[var(--editorial-border)]',
      Icon: FileEdit,
    },
    scheduled: {
      label: 'Programada',
      cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
      Icon: Clock,
    },
    unpublished: {
      label: 'Retirada',
      cls: 'bg-neutral-500/15 text-[var(--editorial-muted)] border-[var(--editorial-border)]',
      Icon: EyeOff,
    },
  };
  const cfg = map[status] || map.draft;
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-display font-bold uppercase tracking-wider ${cfg.cls}`}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export const CollabPostsTab: React.FC<CollabPostsTabProps> = ({
  myPosts,
  authorUid,
  initialStatusFilter = 'all',
  onEditPost,
  onNavigate,
  onError,
}) => {
  const [postQuery, setPostQuery] = useState('');
  const [postStatusFilter, setPostStatusFilter] = useState<'all' | PostStatus>(initialStatusFilter);

  useEffect(() => {
    setPostStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | PostStatus, number> = {
      all: myPosts.length,
      published: 0,
      in_review: 0,
      draft: 0,
      scheduled: 0,
      unpublished: 0,
    };
    for (const p of myPosts) {
      if (p.status in counts) {
        counts[p.status] += 1;
      }
    }
    return counts;
  }, [myPosts]);

  const filteredPosts = useMemo(() => {
    const q = postQuery.trim().toLowerCase();
    return myPosts.filter((p) => {
      if (postStatusFilter !== 'all' && p.status !== postStatusFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.categoryName} ${p.type}`.toLowerCase().includes(q);
    });
  }, [myPosts, postQuery, postStatusFilter]);

  const handleDuplicatePost = async (source: Post) => {
    onError('');
    try {
      const newId = generateId('post');
      const payload = buildCleanDuplicatePostPayload(
        source,
        newId,
        {
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        {
          authorId: authorUid,
          authorProfileId: authorUid,
          authorIdentityType: 'collaborator',
          authorVerified: true,
        }
      );
      await setDoc(doc(db, 'posts', newId), payload);
    } catch {
      onError('No se pudo duplicar la publicación.');
    }
  };

  return (
    <div className="space-y-4">
      {myPosts.length > 0 && (
        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Todas'],
                ['published', 'Publicadas'],
                ['in_review', 'En revisión'],
                ['draft', 'Borradores'],
                ['scheduled', 'Programadas'],
                ['unpublished', 'Retiradas'],
              ] as Array<['all' | PostStatus, string]>
            ).map(([st, label]) => (
              <FilterChip key={st} active={postStatusFilter === st} onClick={() => setPostStatusFilter(st)}>
                <span>{label}</span>
                <span className="font-tabular opacity-75">({statusCounts[st]})</span>
              </FilterChip>
            ))}
          </div>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={postQuery}
              onChange={(e) => setPostQuery(e.target.value)}
              placeholder="Filtrar tus publicaciones por título, categoría o formato..."
              className={`${editorialInputClass} !pl-10 min-h-[42px] py-2`}
            />
          </div>
        </div>
      )}

      {myPosts.length === 0 ? (
        <EmptyState
          icon={<Edit3 className="w-6 h-6" />}
          kicker="Tu escritorio editorial"
          title="Todavía no tienes publicaciones"
          description="Redacta crónicas, reportajes, columnas o entregas multimedia con el editor por bloques."
          action={<EditorialButton onClick={() => onEditPost(null)}>Crear primera publicación</EditorialButton>}
        />
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="Sin coincidencias"
          description="No hay entregas que coincidan con el filtro aplicado."
          action={
            <EditorialButton
              variant="secondary"
              onClick={() => {
                setPostQuery('');
                setPostStatusFilter('all');
              }}
            >
              Limpiar filtros
            </EditorialButton>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] font-display text-xs uppercase tracking-wider text-[var(--editorial-muted)]">
              <tr>
                <th className="px-4 py-3">Titular</th>
                <th className="px-4 py-3">Formato</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Lecturas</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--editorial-border)]">
              {filteredPosts.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--editorial-surface-subtle)]/60 transition-colors">
                  <td className="px-4 py-3 font-semibold max-w-sm space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/articulo/${p.slug}`)}
                      className="text-left hover:text-[var(--editorial-primary)] cursor-pointer text-[var(--editorial-ink)] block leading-snug"
                    >
                      {p.title}
                    </button>
                    <p className="text-[11px] font-normal text-[var(--editorial-muted)] font-tabular">
                      {p.categoryName} · {formatDateEs(p.publishedAt || p.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase font-display text-[var(--editorial-muted)]">{p.type}</td>
                  <td className="px-4 py-3">{renderPostStatusBadge(p.status)}</td>
                  <td className="px-4 py-3 text-right font-tabular">{(p.viewCount || 0).toLocaleString('es-CO')}</td>
                  <td className="px-4 py-3 text-right space-x-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditPost(p)}
                      className="text-xs font-display font-bold uppercase hover:text-[var(--editorial-primary)] cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicatePost(p)}
                      className="inline-flex items-center gap-1 text-xs font-display font-bold uppercase text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>Duplicar</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        onError('');
                        try {
                          await deleteDoc(doc(db, 'posts', p.id));
                        } catch {
                          onError('No se pudo eliminar la publicación.');
                        }
                      }}
                      className="text-xs font-display font-bold uppercase text-red-600 hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
