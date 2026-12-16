import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Layers, Newspaper } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { formatIsoDateEs } from '../lib/tolimaData';
import { Post } from '../types/editorial';
import { ArticleCard } from './ArticleCard';
import { TypographicCover } from './editorial/TypographicCover';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EmptyState,
  SectionHeader,
} from './ui/EditorialPrimitives';

interface WeeklyEditionsPageProps {
  slug?: string;
}

export const WeeklyEditionsPage: React.FC<WeeklyEditionsPageProps> = ({ slug }) => {
  const { weeklyEditions, publishedPosts, siteConfig, navigate } = useSite();

  const sortedEditions = useMemo(
    () => [...weeklyEditions].sort((a, b) => (b.editionNumber || 0) - (a.editionNumber || 0)),
    [weeklyEditions]
  );

  const selectedEdition = useMemo(() => {
    if (sortedEditions.length === 0) return null;
    if (!slug) return sortedEditions[0];
    return sortedEditions.find((ed) => ed.slug === slug) || null;
  }, [sortedEditions, slug]);

  const linkedPosts = useMemo(() => {
    if (!selectedEdition) return [] as Post[];
    const ids = Array.from(
      new Set([
        ...(selectedEdition.featuredPostId ? [selectedEdition.featuredPostId] : []),
        ...(selectedEdition.postIds || []),
      ])
    );
    const byId = new Map(publishedPosts.map((p) => [p.id, p]));
    return ids.map((id) => byId.get(id)).filter((p): p is Post => Boolean(p));
  }, [selectedEdition, publishedPosts]);

  const featuredPost = useMemo(() => {
    if (!selectedEdition?.featuredPostId) return linkedPosts[0] || null;
    return linkedPosts.find((p) => p.id === selectedEdition.featuredPostId) || linkedPosts[0] || null;
  }, [selectedEdition, linkedPosts]);

  const secondaryPosts = useMemo(() => {
    if (!featuredPost) return linkedPosts;
    return linkedPosts.filter((p) => p.id !== featuredPost.id);
  }, [linkedPosts, featuredPost]);

  if (slug && !selectedEdition) {
    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-12 animate-fade-up`}>
        <EmptyState
          icon={<Newspaper className="w-6 h-6" aria-hidden="true" />}
          kicker="Archivo de ediciones"
          title="Edición no encontrada"
          description="La edición semanal solicitada no existe o todavía no ha sido publicada por la dirección editorial."
          action={
            <EditorialButton variant="primary" onClick={() => navigate('/ediciones')}>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ver archivo de ediciones</span>
            </EditorialButton>
          }
        />
      </main>
    );
  }

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-12 space-y-12 animate-fade-up`}>
      <SectionHeader
        kicker="Portada de la semana · Fase 4"
        title={
          slug && selectedEdition
            ? `Edición N.º ${String(selectedEdition.editionNumber).padStart(3, '0')}`
            : 'Portada de la semana y archivo de ediciones'
        }
        subtitle="Ediciones numeradas de Revista Digital Alternativa desde Flandes, Tolima, con portada tipográfica y dossier de lecturas clave."
        action={
          slug ? (
            <EditorialButton variant="secondary" size="sm" onClick={() => navigate('/ediciones')}>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Todas las ediciones</span>
            </EditorialButton>
          ) : (
            <EditorialButton variant="secondary" size="sm" onClick={() => navigate('/expedientes')}>
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Expedientes abiertos</span>
            </EditorialButton>
          )
        }
      />

      {!selectedEdition ? (
        <EmptyState
          icon={<Newspaper className="w-6 h-6" aria-hidden="true" />}
          kicker="Hemeroteca semanal"
          title="Primera edición numerada en preparación"
          description="Cuando la dirección editorial publique la primera Portada de la semana desde el panel administrativo, aparecerá aquí junto con el archivo cronológico de ediciones anteriores."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <EditorialButton variant="primary" onClick={() => navigate('/')}>
                Volver a portada
              </EditorialButton>
              <EditorialButton variant="secondary" onClick={() => navigate('/expedientes')}>
                Explorar expedientes
              </EditorialButton>
            </div>
          }
        />
      ) : (
        <>
          {/* Portada tipográfica monumental */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[var(--editorial-border-strong)] shadow-lg min-h-[380px] sm:min-h-[460px] flex">
              <TypographicCover
                variant="edition"
                editionNumber={selectedEdition.editionNumber}
                kicker={slug ? 'Edición numerada' : 'Portada de la semana'}
                headline={selectedEdition.headline}
                subheadline={selectedEdition.subheadline}
                dateLabel={selectedEdition.dateLabel || formatIsoDateEs(selectedEdition.publishedDate)}
                siteName={siteConfig.siteName}
                logoUrl={siteConfig.logoUrl}
                themeStyle={selectedEdition.themeStyle || 'ink'}
                className="w-full"
              />
            </div>

            <aside className="lg:col-span-5 rounded-xl editorial-double-rule border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-display font-bold uppercase tracking-[0.14em]">
                  <span className="text-[var(--editorial-primary)]">
                    Edición N.º {String(selectedEdition.editionNumber).padStart(3, '0')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-tabular text-[var(--editorial-muted)]">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {selectedEdition.dateLabel || formatIsoDateEs(selectedEdition.publishedDate)}
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-tight text-[var(--editorial-ink)]">
                  {selectedEdition.headline}
                </h2>

                {selectedEdition.editorNote ? (
                  <div className="space-y-1.5 border-l-2 border-[var(--editorial-primary)] pl-4">
                    <p className="font-display text-[11px] font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
                      Nota de la dirección
                    </p>
                    <p className="font-editorial text-sm sm:text-base text-[var(--editorial-ink)]/90 leading-relaxed whitespace-pre-line">
                      {selectedEdition.editorNote}
                    </p>
                  </div>
                ) : (
                  selectedEdition.subheadline && (
                    <p className="font-editorial text-base text-[var(--editorial-muted)] leading-relaxed">
                      {selectedEdition.subheadline}
                    </p>
                  )
                )}
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--editorial-border)]">
                {featuredPost ? (
                  <div className="space-y-2">
                    <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[var(--editorial-muted)]">
                      Entrega principal de esta edición
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/articulo/${featuredPost.slug}`)}
                      className="w-full text-left group rounded-lg border border-[var(--editorial-border)] bg-[var(--editorial-paper)] p-3.5 hover:border-[var(--editorial-primary)] transition-colors cursor-pointer space-y-1"
                    >
                      <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                        {featuredPost.categoryName} · {featuredPost.readTimeMinutes || 4} min
                      </p>
                      <p className="font-display text-base font-extrabold leading-snug text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                        {featuredPost.title}
                      </p>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-editorial text-[var(--editorial-muted)]">
                    Esta edición aún no tiene entregas enlazadas desde el archivo.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {featuredPost && (
                    <EditorialButton
                      variant="primary"
                      size="md"
                      onClick={() => navigate(`/articulo/${featuredPost.slug}`)}
                    >
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      <span>Leer entrega principal</span>
                    </EditorialButton>
                  )}
                  <EditorialButton
                    variant="secondary"
                    size="md"
                    onClick={() => navigate('/tolima')}
                  >
                    <span>Voces del territorio</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </EditorialButton>
                </div>
              </div>
            </aside>
          </section>

          {/* Entregas incluidas en esta edición */}
          {secondaryPosts.length > 0 && (
            <section className="space-y-5 editorial-rule-top pt-8">
              <SectionHeader
                kicker={`Contenido de la edición N.º ${String(selectedEdition.editionNumber).padStart(3, '0')}`}
                title="En esta edición"
                subtitle="Artículos, investigaciones y crónicas seleccionadas para este número."
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {secondaryPosts.map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          )}

          {/* Archivo de ediciones anteriores */}
          {sortedEditions.length > 1 && (
            <section className="space-y-6 editorial-rule-top pt-8">
              <SectionHeader
                kicker="Hemeroteca numerada"
                title="Archivo de ediciones anteriores"
                subtitle={`${sortedEditions.length} ediciones publicadas desde Flandes, Tolima.`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {sortedEditions.map((ed) => {
                  const isCurrent = ed.id === selectedEdition.id;
                  return (
                    <a
                      key={ed.id}
                      href={`/edicion/${ed.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/edicion/${ed.slug}`);
                      }}
                      className={`group rounded-xl overflow-hidden border transition-all flex flex-col ${
                        isCurrent
                          ? 'border-[var(--editorial-primary)] ring-2 ring-[var(--editorial-primary)]/20'
                          : 'border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full flex">
                        <TypographicCover
                          variant="edition"
                          compact
                          editionNumber={ed.editionNumber}
                          kicker={isCurrent ? 'Edición abierta' : 'Archivo semanal'}
                          headline={ed.headline}
                          dateLabel={ed.dateLabel || formatIsoDateEs(ed.publishedDate)}
                          siteName={siteConfig.siteName}
                          logoUrl={siteConfig.logoUrl}
                          themeStyle={ed.themeStyle || 'ink'}
                          className="w-full"
                        />
                      </div>
                      <div className="p-4 bg-[var(--editorial-surface)] border-t border-[var(--editorial-border)] flex items-center justify-between gap-2 text-xs font-display font-bold uppercase tracking-wider">
                        <span className="text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                          N.º {String(ed.editionNumber).padStart(3, '0')} · Abrir edición
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--editorial-primary)] shrink-0" aria-hidden="true" />
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
};
