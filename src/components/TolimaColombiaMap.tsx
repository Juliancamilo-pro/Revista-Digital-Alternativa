import React from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { Post } from '../types/editorial';

export interface EditorialRegionItem {
  id: string;
  label: string;
  shortLabel: string;
  zone: string;
  keywords: string[];
}

export const EDITORIAL_REGIONS: EditorialRegionItem[] = [
  {
    id: 'Ibagué y Centro Tolima',
    label: 'Ibagué y Centro Tolima',
    shortLabel: 'Ibagué y Centro',
    zone: 'Cordillera Central',
    keywords: ['ibagué', 'ibague', 'centro tolima', 'combeima', 'cajamarca', 'alvarado', 'piedras'],
  },
  {
    id: 'Norte del Tolima',
    label: 'Norte del Tolima',
    shortLabel: 'Norte Tolima',
    zone: 'Cordillera y Nevados',
    keywords: ['norte del tolima', 'honda', 'líbano', 'libano', 'mariquita', 'lérida', 'lerida', 'fresno', 'armenia', 'murillo'],
  },
  {
    id: 'Sur del Tolima',
    label: 'Sur del Tolima',
    shortLabel: 'Sur Tolima',
    zone: 'Páramos y Macizo',
    keywords: ['sur del tolima', 'chaparral', 'natagaima', 'planadas', 'rioblanco', 'ortega', 'coyaima', 'ataco'],
  },
  {
    id: 'Oriente y Valle del Magdalena',
    label: 'Oriente y Valle del Magdalena',
    shortLabel: 'Magdalena / Oriente',
    zone: 'Valle cálido',
    keywords: ['espinal', 'melgar', 'flandes', 'guamo', 'purificación', 'purificacion', 'icononzo', 'magdalena'],
  },
  {
    id: 'Bogotá y Región Andina',
    label: 'Bogotá y Región Andina',
    shortLabel: 'Bogotá y Andina',
    zone: 'Andina',
    keywords: ['bogotá', 'bogota', 'andina', 'cundinamarca', 'boyacá', 'boyaca', 'antioquia', 'medellín', 'medellin', 'huila', 'eje cafetero'],
  },
  {
    id: 'Caribe',
    label: 'Caribe',
    shortLabel: 'Región Caribe',
    zone: 'Litoral Norte',
    keywords: ['caribe', 'barranquilla', 'cartagena', 'santa marta', 'córdoba', 'cordoba', 'sucre', 'cesar', 'guajira', 'bolívar', 'bolivar'],
  },
  {
    id: 'Pacífico',
    label: 'Pacífico',
    shortLabel: 'Región Pacífico',
    zone: 'Litoral Occidental',
    keywords: ['pacífico', 'pacifico', 'cali', 'valle', 'cauca', 'chocó', 'choco', 'nariño', 'narino', 'buenaventura'],
  },
  {
    id: 'Orinoquía y Amazonía',
    label: 'Orinoquía y Amazonía',
    shortLabel: 'Orinoquía y Amazonía',
    zone: 'Oriente y Selva',
    keywords: ['orinoquía', 'orinoquia', 'amazonía', 'amazonia', 'meta', 'llanos', 'caquetá', 'caqueta', 'putumayo', 'casanare', 'arauca', 'guaviare'],
  },
  {
    id: 'Nacional',
    label: 'Nacional',
    shortLabel: 'Cobertura Nacional',
    zone: 'Todo el país',
    keywords: ['nacional', 'colombia', 'congreso', 'reforma', 'país', 'pais'],
  },
];

export function matchesPostRegion(post: Post, regionId: string | null): boolean {
  if (!regionId) return true;
  const targetLower = regionId.toLowerCase();
  if ((post.regionTag || '').trim().toLowerCase() === targetLower) {
    return true;
  }
  const region = EDITORIAL_REGIONS.find((r) => r.id === regionId);
  const haystack = [
    post.regionTag || '',
    post.categoryName,
    post.categorySlug,
    post.title,
    post.subtitle || '',
    ...(post.tags || []),
  ]
    .join(' ')
    .toLowerCase();

  if (haystack.includes(targetLower)) return true;
  if (!region) return false;
  return region.keywords.some((kw) => haystack.includes(kw));
}

interface TolimaColombiaMapProps {
  posts: Post[];
  selectedRegion: string | null;
  onSelectRegion: (regionId: string | null) => void;
  compact?: boolean;
}

export const TolimaColombiaMap: React.FC<TolimaColombiaMapProps> = ({
  posts,
  selectedRegion,
  onSelectRegion,
  compact = false,
}) => {
  const counts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const region of EDITORIAL_REGIONS) {
      map[region.id] = posts.filter((p) => matchesPostRegion(p, region.id)).length;
    }
    return map;
  }, [posts]);

  return (
    <section
      aria-label="Mapa editorial de cobertura en Tolima y Colombia"
      className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-3">
        <div className="space-y-0.5">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cartografía informativa · Tolima y Colombia</span>
          </p>
          <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
            Explorar por territorio y subregión
          </h3>
        </div>
        {selectedRegion && (
          <button
            type="button"
            onClick={() => onSelectRegion(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--editorial-primary)] text-[var(--editorial-primary)] hover:bg-[var(--editorial-primary)] hover:text-white font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver todo el país</span>
          </button>
        )}
      </div>

      <div className={compact ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-center'}>
        {!compact && (
          <div className="lg:col-span-4 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 flex flex-col items-center justify-center text-center space-y-2">
            <svg
              viewBox="0 0 220 240"
              aria-hidden="true"
              className="w-40 h-44 text-[var(--editorial-ink)]"
            >
              {/* Esquema editorial estilizado de las macro-regiones de Colombia con foco central en Tolima */}
              <path
                d="M78,24 L134,18 L156,52 L138,76 L118,80 L84,68 Z"
                fill="currentColor"
                fillOpacity={selectedRegion === 'Caribe' ? '0.28' : '0.09'}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <path
                d="M54,70 L84,68 L74,138 L46,144 L40,104 Z"
                fill="currentColor"
                fillOpacity={selectedRegion === 'Pacífico' ? '0.28' : '0.09'}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <path
                d="M84,68 L138,76 L142,138 L92,150 L74,138 Z"
                fill="currentColor"
                fillOpacity={selectedRegion === 'Bogotá y Región Andina' ? '0.28' : '0.12'}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <path
                d="M142,84 L196,98 L188,162 L138,166 L124,218 L88,196 L92,150 L142,138 Z"
                fill="currentColor"
                fillOpacity={selectedRegion === 'Orinoquía y Amazonía' ? '0.28' : '0.09'}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              {/* Corazón del Tolima resaltado */}
              <path
                d="M86,102 L106,96 L112,126 L94,142 L80,126 Z"
                fill="var(--editorial-primary)"
                fillOpacity={selectedRegion?.includes('Tolima') || selectedRegion?.includes('Magdalena') ? '0.9' : '0.68'}
                stroke="var(--editorial-ink)"
                strokeWidth="1.5"
              />
              <circle cx="96" cy="116" r="3.5" fill="#FFFFFF" />
            </svg>
            <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
              Tolima, eje andino y cobertura nacional
            </p>
            <p className="text-[11px] text-[var(--editorial-muted)] font-editorial">
              Selecciona una región para filtrar notas etiquetadas o asociadas al territorio.
            </p>
          </div>
        )}

        <div className={compact ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2' : 'lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5'}>
          {EDITORIAL_REGIONS.map((reg) => {
            const count = counts[reg.id] || 0;
            const active = selectedRegion === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => onSelectRegion(active ? null : reg.id)}
                className={`text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)] text-white shadow-xs'
                    : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)]/60 text-[var(--editorial-ink)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold uppercase tracking-wide truncate">
                    {compact ? reg.shortLabel : reg.label}
                  </p>
                  {!compact && (
                    <p
                      className={`text-[11px] truncate ${
                        active ? 'text-white/80' : 'text-[var(--editorial-muted)]'
                      }`}
                    >
                      {reg.zone}
                    </p>
                  )}
                </div>
                <span
                  className={`font-tabular text-xs font-bold shrink-0 ${
                    active ? 'text-white' : 'text-[var(--editorial-primary)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
