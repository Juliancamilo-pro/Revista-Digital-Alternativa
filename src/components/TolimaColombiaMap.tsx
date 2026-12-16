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
    label: 'Flandes y Valle del Magdalena',
    shortLabel: 'Flandes / Oriente',
    zone: 'Sede editorial · Valle del Magdalena',
    keywords: ['flandes', 'espinal', 'melgar', 'guamo', 'purificación', 'purificacion', 'icononzo', 'carmen de apicalá', 'suárez', 'coello', 'magdalena'],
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

  const isTolimaSelected = Boolean(
    selectedRegion && (selectedRegion.includes('Tolima') || selectedRegion.includes('Magdalena'))
  );

  const handleSvgRegionActivate = (regionId: string) => {
    onSelectRegion(selectedRegion === regionId ? null : regionId);
  };

  const handleSvgKeyDown = (e: React.KeyboardEvent, regionId: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSvgRegionActivate(regionId);
    }
  };

  const hoveredHint = selectedRegion
    ? `Filtro activo: ${selectedRegion}`
    : 'Haz clic en una región del mapa o en la lista para filtrar';

  return (
    <section
      aria-label="Mapa editorial de cobertura en Tolima y Colombia"
      className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-3">
        <div className="space-y-0.5">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cartografía informativa · Desde Flandes, Tolima</span>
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

      <div className={compact ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-center' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-center'}>
        <div
          className={`${
            compact ? 'lg:col-span-3 p-3.5' : 'lg:col-span-4 p-4'
          } rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex flex-col items-center justify-center text-center space-y-2`}
        >
          <svg
            viewBox="0 0 220 240"
            role="img"
            aria-label="Mapa interactivo de macro-regiones de Colombia con eje en Tolima"
            className={compact ? 'w-32 h-36 text-[var(--editorial-ink)] select-none' : 'w-40 h-44 text-[var(--editorial-ink)] select-none'}
          >
            {/* Región Caribe */}
            <path
              d="M78,24 L134,18 L156,52 L138,76 L118,80 L84,68 Z"
              role="button"
              tabIndex={0}
              aria-label={`Filtrar por Región Caribe (${counts['Caribe'] || 0} notas)`}
              aria-pressed={selectedRegion === 'Caribe'}
              onClick={() => handleSvgRegionActivate('Caribe')}
              onKeyDown={(e) => handleSvgKeyDown(e, 'Caribe')}
              fill={selectedRegion === 'Caribe' ? 'var(--editorial-primary)' : 'currentColor'}
              fillOpacity={selectedRegion === 'Caribe' ? '0.82' : '0.1'}
              stroke="currentColor"
              strokeOpacity={selectedRegion === 'Caribe' ? '0.85' : '0.35'}
              strokeWidth="1.5"
              className="cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
            >
              <title>Caribe ({counts['Caribe'] || 0})</title>
            </path>
            {/* Región Pacífico */}
            <path
              d="M54,70 L84,68 L74,138 L46,144 L40,104 Z"
              role="button"
              tabIndex={0}
              aria-label={`Filtrar por Región Pacífico (${counts['Pacífico'] || 0} notas)`}
              aria-pressed={selectedRegion === 'Pacífico'}
              onClick={() => handleSvgRegionActivate('Pacífico')}
              onKeyDown={(e) => handleSvgKeyDown(e, 'Pacífico')}
              fill={selectedRegion === 'Pacífico' ? 'var(--editorial-primary)' : 'currentColor'}
              fillOpacity={selectedRegion === 'Pacífico' ? '0.82' : '0.1'}
              stroke="currentColor"
              strokeOpacity={selectedRegion === 'Pacífico' ? '0.85' : '0.35'}
              strokeWidth="1.5"
              className="cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
            >
              <title>Pacífico ({counts['Pacífico'] || 0})</title>
            </path>
            {/* Región Andina y Bogotá */}
            <path
              d="M84,68 L138,76 L142,138 L92,150 L74,138 Z"
              role="button"
              tabIndex={0}
              aria-label={`Filtrar por Bogotá y Región Andina (${counts['Bogotá y Región Andina'] || 0} notas)`}
              aria-pressed={selectedRegion === 'Bogotá y Región Andina'}
              onClick={() => handleSvgRegionActivate('Bogotá y Región Andina')}
              onKeyDown={(e) => handleSvgKeyDown(e, 'Bogotá y Región Andina')}
              fill={selectedRegion === 'Bogotá y Región Andina' ? 'var(--editorial-primary)' : 'currentColor'}
              fillOpacity={selectedRegion === 'Bogotá y Región Andina' ? '0.82' : '0.13'}
              stroke="currentColor"
              strokeOpacity={selectedRegion === 'Bogotá y Región Andina' ? '0.85' : '0.35'}
              strokeWidth="1.5"
              className="cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
            >
              <title>Bogotá y Región Andina ({counts['Bogotá y Región Andina'] || 0})</title>
            </path>
            {/* Orinoquía y Amazonía */}
            <path
              d="M142,84 L196,98 L188,162 L138,166 L124,218 L88,196 L92,150 L142,138 Z"
              role="button"
              tabIndex={0}
              aria-label={`Filtrar por Orinoquía y Amazonía (${counts['Orinoquía y Amazonía'] || 0} notas)`}
              aria-pressed={selectedRegion === 'Orinoquía y Amazonía'}
              onClick={() => handleSvgRegionActivate('Orinoquía y Amazonía')}
              onKeyDown={(e) => handleSvgKeyDown(e, 'Orinoquía y Amazonía')}
              fill={selectedRegion === 'Orinoquía y Amazonía' ? 'var(--editorial-primary)' : 'currentColor'}
              fillOpacity={selectedRegion === 'Orinoquía y Amazonía' ? '0.82' : '0.1'}
              stroke="currentColor"
              strokeOpacity={selectedRegion === 'Orinoquía y Amazonía' ? '0.85' : '0.35'}
              strokeWidth="1.5"
              className="cursor-pointer transition-opacity hover:opacity-80 focus:outline-none"
            >
              <title>Orinoquía y Amazonía ({counts['Orinoquía y Amazonía'] || 0})</title>
            </path>
            {/* Corazón del Tolima interactivo */}
            <path
              d="M86,102 L106,96 L112,126 L94,142 L80,126 Z"
              role="button"
              tabIndex={0}
              aria-label={`Filtrar por Flandes y Valle del Magdalena (${counts['Oriente y Valle del Magdalena'] || 0} notas)`}
              aria-pressed={isTolimaSelected}
              onClick={() => handleSvgRegionActivate('Oriente y Valle del Magdalena')}
              onKeyDown={(e) => handleSvgKeyDown(e, 'Oriente y Valle del Magdalena')}
              fill="var(--editorial-primary)"
              fillOpacity={isTolimaSelected ? '1' : '0.72'}
              stroke="var(--editorial-ink)"
              strokeWidth={isTolimaSelected ? '2.2' : '1.5'}
              className="cursor-pointer transition-all hover:opacity-95 focus:outline-none"
            >
              <title>Tolima · Sede en Flandes ({counts['Oriente y Valle del Magdalena'] || 0})</title>
            </path>
            <circle cx="104" cy="112" r="4" fill="#FACC15" stroke="#111111" strokeWidth="1.2" pointerEvents="none" />
          </svg>
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-ink)]">
            {compact ? 'Mapa interactivo · Flandes, Tolima' : 'Sede en Flandes, Tolima · Cobertura nacional'}
          </p>
          <p className="text-[11px] text-[var(--editorial-muted)] font-editorial leading-snug">
            {hoveredHint}
          </p>
        </div>

        <div
          className={
            compact
              ? 'lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 gap-2.5'
              : 'lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5'
          }
        >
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
