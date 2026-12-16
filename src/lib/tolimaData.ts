export interface TolimaMunicipality {
  name: string;
  subregion: string;
  isEditorialHome?: boolean;
}

export const TOLIMA_MUNICIPALITIES: TolimaMunicipality[] = [
  { name: 'Flandes', subregion: 'Oriente y Valle del Magdalena', isEditorialHome: true },
  { name: 'Ibagué', subregion: 'Ibagué y Centro Tolima' },
  { name: 'El Espinal', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Melgar', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Guamo', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Purificación', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Carmen de Apicalá', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Coello', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Cunday', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Icononzo', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Saldaña', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Suárez', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Villarrica', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Prado', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Dolores', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Alpujarra', subregion: 'Oriente y Valle del Magdalena' },
  { name: 'Alvarado', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Anzoátegui', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Cajamarca', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Piedras', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Rovira', subregion: 'Ibagué y Centro Tolima' },
  { name: 'San Antonio', subregion: 'Ibagué y Centro Tolima' },
  { name: 'San Luis', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Valle de San Juan', subregion: 'Ibagué y Centro Tolima' },
  { name: 'Honda', subregion: 'Norte del Tolima' },
  { name: 'Líbano', subregion: 'Norte del Tolima' },
  { name: 'San Sebastián de Mariquita', subregion: 'Norte del Tolima' },
  { name: 'Lérida', subregion: 'Norte del Tolima' },
  { name: 'Fresno', subregion: 'Norte del Tolima' },
  { name: 'Armero Guayabal', subregion: 'Norte del Tolima' },
  { name: 'Ambalema', subregion: 'Norte del Tolima' },
  { name: 'Casabianca', subregion: 'Norte del Tolima' },
  { name: 'Falan', subregion: 'Norte del Tolima' },
  { name: 'Herveo', subregion: 'Norte del Tolima' },
  { name: 'Murillo', subregion: 'Norte del Tolima' },
  { name: 'Palocabildo', subregion: 'Norte del Tolima' },
  { name: 'Santa Isabel', subregion: 'Norte del Tolima' },
  { name: 'Venadillo', subregion: 'Norte del Tolima' },
  { name: 'Villahermosa', subregion: 'Norte del Tolima' },
  { name: 'Chaparral', subregion: 'Sur del Tolima' },
  { name: 'Planadas', subregion: 'Sur del Tolima' },
  { name: 'Ataco', subregion: 'Sur del Tolima' },
  { name: 'Rioblanco', subregion: 'Sur del Tolima' },
  { name: 'Natagaima', subregion: 'Sur del Tolima' },
  { name: 'Coyaima', subregion: 'Sur del Tolima' },
  { name: 'Ortega', subregion: 'Sur del Tolima' },
  { name: 'Roncesvalles', subregion: 'Sur del Tolima' },
];

export interface DaysWithoutResponseResult {
  days: number;
  active: boolean;
  stopped: boolean;
  hasStartDate: boolean;
  sentDateLabel: string;
  responseDateLabel: string;
}

function parseIsoDayUtc(isoDate?: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return null;
  const [y, m, d] = isoDate.trim().split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Number.isNaN(utc) ? null : utc;
}

export function formatIsoDateEs(isoDate?: string): string {
  const utc = parseIsoDayUtc(isoDate);
  if (utc === null) return '';
  return new Date(utc).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Calcula el contador "Días sin respuesta" de un Expediente:
 * - Empieza en `questionsSentAt` (YYYY-MM-DD).
 * - Se detiene automáticamente cuando existe `responseReceivedAt` (YYYY-MM-DD).
 */
export function computeDaysWithoutResponse(
  questionsSentAt?: string,
  responseReceivedAt?: string
): DaysWithoutResponseResult {
  const startUtc = parseIsoDayUtc(questionsSentAt);
  if (startUtc === null) {
    return {
      days: 0,
      active: false,
      stopped: false,
      hasStartDate: false,
      sentDateLabel: '',
      responseDateLabel: '',
    };
  }

  const endUtc = parseIsoDayUtc(responseReceivedAt);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = endUtc !== null ? endUtc : todayUtc;
  const diffDays = Math.max(0, Math.floor((targetUtc - startUtc) / (1000 * 60 * 60 * 24)));

  return {
    days: diffDays,
    active: endUtc === null,
    stopped: endUtc !== null,
    hasStartDate: true,
    sentDateLabel: formatIsoDateEs(questionsSentAt),
    responseDateLabel: endUtc !== null ? formatIsoDateEs(responseReceivedAt) : '',
  };
}
