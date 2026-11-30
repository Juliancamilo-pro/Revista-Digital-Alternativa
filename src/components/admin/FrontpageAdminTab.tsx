import React, { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { HomepageSectionConfig, Post, SiteConfig } from '../../types/editorial';
import { EditorialButton, SectionHeader, editorialInputClass } from '../ui/EditorialPrimitives';

interface FrontpageAdminTabProps {
  cfgDraft: SiteConfig;
  setCfgDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  allPostsForAdmin: Post[];
  onSaveConfig: (next: SiteConfig, msg: string, logAction?: string) => Promise<void>;
}

export const FrontpageAdminTab: React.FC<FrontpageAdminTabProps> = ({
  cfgDraft,
  setCfgDraft,
  allPostsForAdmin,
  onSaveConfig,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const handleMoveSection = (index: number, targetIndex: number) => {
    const list = [...cfgDraft.homepageSections].sort((a, b) => a.order - b.order);
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(targetIndex, 0, item);
    const reordered = list.map((s, idx) => ({ ...s, order: idx }));
    setCfgDraft({ ...cfgDraft, homepageSections: reordered });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Composición de portada"
        title="Portada y vitrina principal"
        subtitle="Reordena los bloques visibles del inicio y elige la nota de apertura."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-lg font-extrabold uppercase tracking-tight">
              Orden y visibilidad de bloques
            </h3>
            <p className="text-xs text-[var(--editorial-muted)]">
              Arrastra las filas o usa las flechas para reorganizar la portada principal.
            </p>
          </div>
          <div className="space-y-2">
            {[...cfgDraft.homepageSections]
              .filter((s) => s.type !== 'live')
              .sort((a, b) => a.order - b.order)
              .map((sec: HomepageSectionConfig, idx: number) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) {
                      handleMoveSection(dragIdx, idx);
                    }
                    setDragIdx(null);
                  }}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] cursor-move"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GripVertical className="w-4 h-4 text-[var(--editorial-muted)] shrink-0" aria-hidden="true" />
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) =>
                        setCfgDraft({
                          ...cfgDraft,
                          homepageSections: cfgDraft.homepageSections.map((s) =>
                            s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                          ),
                        })
                      }
                    />
                    <span className="font-display font-bold uppercase text-sm truncate">{sec.title}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Subir ${sec.title}`}
                      onClick={() => handleMoveSection(idx, idx - 1)}
                      className="p-1.5 rounded-full hover:bg-[var(--editorial-surface)] cursor-pointer transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Bajar ${sec.title}`}
                      onClick={() => handleMoveSection(idx, idx + 1)}
                      className="p-1.5 rounded-full hover:bg-[var(--editorial-surface)] cursor-pointer transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
          <EditorialButton
            onClick={() =>
              onSaveConfig(cfgDraft, 'Diseño de portada actualizado.', 'Orden de portada actualizado')
            }
          >
            Guardar orden de portada
          </EditorialButton>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
          <h3 className="font-display text-lg font-extrabold uppercase tracking-tight">
            Nota principal y destacadas
          </h3>
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1.5">
              Nota principal de apertura
            </label>
            <select
              value={cfgDraft.heroPostId || ''}
              onChange={(e) => setCfgDraft({ ...cfgDraft, heroPostId: e.target.value })}
              className={editorialInputClass}
            >
              <option value="">Automática (última destacada)</option>
              {allPostsForAdmin
                .filter((p) => p.status === 'published')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block font-display text-xs font-bold uppercase mb-2">
              Fijar hasta 3 notas destacadas
            </label>
            <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
              {allPostsForAdmin
                .filter((p) => p.status === 'published')
                .map((p) => {
                  const checked = (cfgDraft.featuredPostIds || []).includes(p.id);
                  return (
                    <label key={p.id} className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        className="mt-0.5"
                        onChange={(e) => {
                          const curr = cfgDraft.featuredPostIds || [];
                          const next = e.target.checked
                            ? [...curr, p.id].slice(0, 3)
                            : curr.filter((id) => id !== p.id);
                          setCfgDraft({ ...cfgDraft, featuredPostIds: next });
                        }}
                      />
                      <span className="leading-snug">{p.title}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <EditorialButton
            variant="ink"
            className="w-full"
            onClick={() =>
              onSaveConfig(cfgDraft, 'Portada principal y destacadas guardadas.', 'Portada destacada actualizada')
            }
          >
            Aplicar selección
          </EditorialButton>
        </div>
      </div>
    </div>
  );
};
