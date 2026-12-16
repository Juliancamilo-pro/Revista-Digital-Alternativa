import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, Droplets, Lock, MapPin, Music2, Sprout, Users, Utensils } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ArticleCard } from './ArticleCard';
import { EditorialImage } from './EditorialImage';
import { TricolorHairline } from './TolimaAccents';
import { TolimaColombiaMap, matchesPostRegion } from './TolimaColombiaMap';
import { TerritoryVoicesSection } from './TerritoryVoicesSection';
import { EDITORIAL_CONTAINER_CLASS, EditorialButton, EmptyState, SectionHeader } from './ui/EditorialPrimitives';
import {
  EditorialEditionReveal,
  EditorialStaggerGroup,
  EditorialStaggerItem,
} from './ui/EditorialMotion';

const TOLIMA_REPORTING_AXES = [
  {
    title: 'Agua, páramos y cordillera',
    query: 'agua',
    description: 'Cobertura sobre el Cañón del Combeima, cuencas hidrográficas y defensa ambiental del territorio.',
    icon: Droplets,
  },
  {
    title: 'Economía campesina y café',
    query: 'café',
    description: 'Voces productoras de planadas, Líbano, Chaparral y el corredor arrocero del valle del Magdalena.',
    icon: Sprout,
  },
  {
    title: 'Memoria sonora y tradición',
    query: 'cultura',
    description: 'Duos de tiple, Conservatorio, festival folclórico y archivos culturales vivos de los municipios.',
    icon: Music2,
  },
  {
    title: 'Comunidades y tejido social',
    query: 'tolima',
    description: 'Juntas veredales, líderes territoriales, juventudes rurales y veedurías ciudadanas.',
    icon: Users,
  },
] as const;

export const TolimaHeritagePage: React.FC = () => {
  const { publishedPosts, navigate, siteConfig } = useSite();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const regionalPosts = useMemo(() => {
    if (selectedRegion) {
      return publishedPosts.filter((p) => matchesPostRegion(p, selectedRegion));
    }
    const terms = ['flandes', 'tolima', 'ibague', 'ibagué', 'espinal', 'melgar', 'magdalena', 'tolimense', 'cultura', 'folclor', 'combeima'];
    return publishedPosts.filter((p) => {
      const haystack = [
        p.regionTag || '',
        p.categorySlug,
        p.categoryName,
        p.title,
        p.subtitle || '',
        ...(p.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return terms.some((term) => haystack.includes(term));
    });
  }, [publishedPosts, selectedRegion]);

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-12 space-y-12 animate-fade-up`}>
      {/* Cabecera territorial desde Flandes, Tolima */}
      <section className="tolima-weave-bg editorial-broadsheet-grain rounded-3xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-xs">
        <TricolorHairline />
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 space-y-5 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-display font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
              <span>Identidad territorial</span>
              <span aria-hidden="true" className="text-[var(--editorial-muted)]">·</span>
              <span>Desde Flandes, Tolima, para Colombia</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold uppercase tracking-tight leading-[1.01] headline-balance">
              Flandes y el Tolima: periodismo con pruebas desde el territorio
            </h1>

            <p className="font-editorial text-base sm:text-xl text-[var(--editorial-muted)] max-w-2xl leading-relaxed">
              Desde Flandes, puerta del Tolima a orillas del río Magdalena, {siteConfig.siteName} narra con rigor, documentos y memoria sonora la vida social, cultural y política de los 47 municipios del departamento y del país.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <EditorialButton
                size="lg"
                onClick={() => {
                  const el = document.getElementById('voces-del-territorio');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>Voces del territorio</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </EditorialButton>
              <EditorialButton variant="secondary" size="lg" onClick={() => navigate('/expedientes')}>
                <span>Expedientes abiertos</span>
              </EditorialButton>
              <EditorialButton variant="ghost" size="lg" onClick={() => navigate('/buzon-seguro')}>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enviar pista regional</span>
              </EditorialButton>
            </div>
          </div>

          <figure className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-neutral-900 border-t lg:border-t-0 lg:border-l border-[var(--editorial-border)] overflow-hidden">
            <EditorialImage
              src="/src/assets/images/tolima_andean_horizon_1797036772275.jpg"
              alt="Horizonte del Tolima entre el valle del Magdalena en Flandes y la Cordillera Central"
              fallbackTitle="Flandes y el Tolima"
              fallbackCategory="Sede editorial"
              width={960}
              height={540}
              priority
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
            <figcaption className="absolute bottom-3 left-4 right-4 text-[11px] font-display font-bold uppercase tracking-wider text-white/95">
              Flandes, Tolima · Puerta del Magdalena y Cordillera Central
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Tres pilares culturales reales del Tolima */}
      <EditorialEditionReveal>
        <section aria-label="Patrimonio cultural y geográfico del Tolima" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3 hover:border-[var(--editorial-primary)]/45 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <div className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
              <Music2 className="w-4 h-4" aria-hidden="true" />
              <span>Música y folclor</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              Tierra del bambuco, la guabina y el rajaleña
            </h2>
            <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
              El Conservatorio del Tolima, los duetos tradicionales de tiple y guitarra, y el Festival Folclórico Colombiano que cada junio reúne expresiones de todo el país consolidaron a Ibagué como referente musical nacional.
            </p>
          </article>

          <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3 hover:border-[var(--editorial-primary)]/45 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <div className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
              <Utensils className="w-4 h-4" aria-hidden="true" />
              <span>Gastronomía tradicional</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              Tamal, lechona y achiras en la mesa tolimense
            </h2>
            <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
              La cocina campesina del departamento combina saberes de hoja de plátano, hornos de barro y maíz: el tamal tolimense de receta tradicional, la lechona artesanal de El Espinal e Ibagué y las achiras del sur tolimense.
            </p>
          </article>

          <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3 hover:border-[var(--editorial-primary)]/45 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <div className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>Territorio y paisaje</span>
            </div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              Del Nevado del Tolima al valle del Magdalena
            </h2>
            <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
              Entre los páramos de la Cordillera Central, el Cañón del Combeima y las llanuras bañadas por el río Magdalena, el territorio articula agricultura cafetera, arroz, agua y defensa ambiental comunitaria.
            </p>
          </article>
        </section>
      </EditorialEditionReveal>

      {/* Ejes de reportería territorial */}
      <section className="space-y-4">
        <SectionHeader
          kicker="Agenda departamental"
          title="Ejes de cobertura en el Tolima"
          subtitle="Explora temáticas clave de la vida regional directamente en el archivo."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TOLIMA_REPORTING_AXES.map((axis) => {
            const Icon = axis.icon;
            return (
              <button
                key={axis.title}
                type="button"
                onClick={() => navigate(`/buscar?q=${encodeURIComponent(axis.query)}`)}
                className="text-left rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2.5 hover:border-[var(--editorial-primary)]/60 hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[var(--editorial-primary)]">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                  {axis.title}
                </h3>
                <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
                  {axis.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mapa interactivo de subregiones */}
      <TolimaColombiaMap
        posts={publishedPosts}
        selectedRegion={selectedRegion}
        onSelectRegion={setSelectedRegion}
      />

      {/* Fase 3: Voces del territorio (testimonios en texto o audio con moderación previa) */}
      <TerritoryVoicesSection />

      {/* Publicaciones reales asociadas al territorio */}
      <section className="space-y-6">
        <SectionHeader
          kicker={selectedRegion ? `Filtro territorial: ${selectedRegion}` : 'Archivo editorial conectado'}
          title={selectedRegion ? `Cobertura en ${selectedRegion}` : 'Cobertura regional, territorio y cultura'}
          action={
            <span className="font-tabular text-xs font-bold uppercase text-[var(--editorial-muted)]">
              {regionalPosts.length} {regionalPosts.length === 1 ? 'publicación' : 'publicaciones'}
            </span>
          }
        />

        {regionalPosts.length === 0 ? (
          <EmptyState
            icon={<Compass className="w-6 h-6" aria-hidden="true" />}
            title={
              selectedRegion
                ? `Sin entregas recientes para ${selectedRegion}`
                : 'Cobertura regional en preparación'
            }
            description={
              selectedRegion
                ? 'Aún no hay artículos etiquetados en esta subregión dentro de la edición actual.'
                : 'Aún no hay publicaciones etiquetadas con Flandes, Tolima o Cultura en la edición actual. Cuando la redacción publique notas sobre el territorio, aparecerán automáticamente aquí.'
            }
            action={
              selectedRegion ? (
                <EditorialButton variant="secondary" onClick={() => setSelectedRegion(null)}>
                  Mostrar toda la cobertura del Tolima
                </EditorialButton>
              ) : (
                <EditorialButton variant="secondary" onClick={() => navigate('/unete')}>
                  ¿Reporteas desde el Tolima? Únete a la red
                </EditorialButton>
              )
            }
          />
        ) : (
          <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {regionalPosts.map((post) => (
              <EditorialStaggerItem key={post.id}>
                <ArticleCard post={post} />
              </EditorialStaggerItem>
            ))}
          </EditorialStaggerGroup>
        )}
      </section>
    </main>
  );
};
