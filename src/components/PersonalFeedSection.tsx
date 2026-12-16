import React, { useEffect, useMemo, useState } from 'react';
import { Check, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  getFollowedCategorySlugs,
  setFollowedCategorySlugs,
  subscribeFollowedCategories,
  toggleFollowedCategorySlug,
} from '../lib/readerPreferences';
import { ArticleCard } from './ArticleCard';
import { SectionHeader } from './ui/EditorialPrimitives';

export const PersonalFeedSection: React.FC = () => {
  const { categories, publishedPosts, navigate } = useSite();
  const [followedSlugs, setFollowedSlugs] = useState<string[]>(() => getFollowedCategorySlugs());
  const [editingTopics, setEditingTopics] = useState(false);

  useEffect(() => {
    return subscribeFollowedCategories(() => {
      setFollowedSlugs(getFollowedCategorySlugs());
    });
  }, []);

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parentId).slice(0, 8),
    [categories]
  );

  const personalPosts = useMemo(() => {
    if (followedSlugs.length === 0) return [];
    const set = new Set(followedSlugs);
    return publishedPosts.filter((p) => set.has(p.categorySlug)).slice(0, 3);
  }, [publishedPosts, followedSlugs]);

  if (topCategories.length === 0 || publishedPosts.length === 0) return null;

  const hasSelection = followedSlugs.length > 0;

  return (
    <section
      aria-label="Tu edición personalizada"
      className="rounded-md editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5"
    >
      <SectionHeader
        kicker="Personalización transparente · Sin algoritmos opacos"
        title={hasSelection ? 'Tu edición personalizada' : 'Arma tu propia portada'}
        subtitle={
          hasSelection
            ? 'Entregas seleccionadas exclusivamente a partir de las secciones que elegiste seguir.'
            : 'Elige los temas que más te interesan para ver aquí tu selección directa cada vez que entres.'
        }
        ornament={<Sparkles className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />}
        action={
          hasSelection ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingTopics((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[var(--editorial-border-strong)] hover:border-[var(--editorial-primary)] font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-ink)] cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                <span>{editingTopics ? 'Listo' : 'Ajustar temas'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFollowedCategorySlugs([]);
                  setEditingTopics(false);
                }}
                className="px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer transition-colors"
              >
                Limpiar
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Selector de temas (siempre visible si aún no eligió o si pulsó Ajustar) */}
      {(!hasSelection || editingTopics) && (
        <div className="flex flex-wrap items-center gap-2">
          {topCategories.map((cat) => {
            const active = followedSlugs.includes(cat.slug);
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFollowedSlugs(toggleFollowedCategorySlug(cat.slug))}
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-sm border text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--editorial-primary)] text-white border-[var(--editorial-primary)]'
                    : 'bg-[var(--editorial-paper)] text-[var(--editorial-ink)] border-[var(--editorial-border)] hover:border-[var(--editorial-primary)]'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Resultados personalizados */}
      {hasSelection && (
        personalPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {personalPosts.map((post) => (
              <ArticleCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="rounded-sm border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-editorial text-[var(--editorial-muted)]">
              Aún no hay publicaciones recientes en las secciones elegidas. Prueba agregando otro tema o explora todo el archivo.
            </p>
            <button
              type="button"
              onClick={() => navigate('/buscar')}
              className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
            >
              Ver archivo completo →
            </button>
          </div>
        )
      )}
    </section>
  );
};
