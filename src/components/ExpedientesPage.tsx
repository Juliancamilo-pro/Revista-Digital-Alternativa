import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  FolderOpen,
  Lock,
  Scale,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { computeDaysWithoutResponse } from '../lib/tolimaData';
import { sanitizeExternalUrl } from '../lib/utils';
import { ExpedienteCaseStatus, SeriesItem } from '../types/editorial';
import { ArticleCard } from './ArticleCard';
import { TypographicCover } from './editorial/TypographicCover';
import { TricolorHairline } from './TolimaAccents';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EmptyState,
  SectionHeader,
} from './ui/EditorialPrimitives';

const STATUS_META: Record<
  ExpedienteCaseStatus,
  {
    label: string;
    badgeClass: string;
    icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  open: {
    label: 'Abierto',
    badgeClass:
      'border-[var(--editorial-primary)]/60 bg-[var(--editorial-primary)]/8 text-[var(--editorial-primary)] dark:text-[#FCA5A5] dark:border-[#F87171]/60',
    icon: FolderOpen,
  },
  answered: {
    label: 'Respondido',
    badgeClass:
      'border-emerald-700/50 bg-emerald-600/10 text-emerald-900 dark:text-emerald-300 dark:border-emerald-400/50',
    icon: CheckCircle2,
  },
  closed: {
    label: 'Cerrado',
    badgeClass:
      'border-[var(--editorial-border-strong)] bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]',
    icon: Lock,
  },
};

function resolveCaseStatus(series: SeriesItem): ExpedienteCaseStatus {
  if (series.caseStatus === 'answered' || series.caseStatus === 'closed') {
    return series.caseStatus;
  }
  return 'open';
}

interface ExpedientesPageProps {
  slug?: string;
}

export const ExpedientesPage: React.FC<ExpedientesPageProps> = ({ slug }) => {
  const { seriesList, publishedPosts, navigate, siteConfig } = useSite();
  const [statusFilter, setStatusFilter] = useState<'all' | ExpedienteCaseStatus>('all');

  const activeSeries = useMemo(() => {
    if (!slug) return null;
    return seriesList.find((s) => s.slug === slug) || null;
  }, [seriesList, slug]);

  // Vista de detalle de un expediente específico (/expediente/:slug)
  if (slug) {
    if (!activeSeries) {
      return (
        <main className={`${EDITORIAL_CONTAINER_CLASS} py-12 sm:py-16 animate-fade-up`}>
          <EmptyState
            icon={<Scale className="w-6 h-6" aria-hidden="true" />}
            title="Expediente no encontrado"
            description="No encontramos un expediente o serie con esa dirección en el archivo actual."
            action={
              <EditorialButton onClick={() => navigate('/expedientes')}>
                Ver expedientes abiertos
              </EditorialButton>
            }
          />
        </main>
      );
    }

    const status = resolveCaseStatus(activeSeries);
    const statusInfo = STATUS_META[status];
    const StatusIcon = statusInfo.icon;
    const counter = computeDaysWithoutResponse(
      activeSeries.questionsSentAt,
      activeSeries.responseReceivedAt
    );
    const relatedPosts = publishedPosts.filter((p) => p.seriesId === activeSeries.id);
    const timeline = Array.isArray(activeSeries.timeline) ? activeSeries.timeline : [];
    const documents = Array.isArray(activeSeries.documents) ? activeSeries.documents : [];

    return (
      <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-12 space-y-10 animate-fade-up`}>
        <div>
          <button
            type="button"
            onClick={() => navigate('/expedientes')}
            className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Todos los expedientes</span>
          </button>
        </div>

        {/* Cabecera del expediente */}
        <section className="border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] overflow-hidden">
          <TricolorHairline />
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--editorial-border)]">
            <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
                  Expediente editorial · La otra versión
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-display text-[11px] font-extrabold uppercase tracking-[0.14em] ${statusInfo.badgeClass}`}
                >
                  <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                  <span>{statusInfo.label}</span>
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[1.02] text-[var(--editorial-ink)] headline-balance">
                {activeSeries.title}
              </h1>

              {activeSeries.description && (
                <p className="font-editorial text-base sm:text-lg text-[var(--editorial-muted)] leading-relaxed max-w-3xl whitespace-pre-line">
                  {activeSeries.description}
                </p>
              )}

              {activeSeries.subjectEntity && (
                <p className="pt-2 border-t border-[var(--editorial-border)] font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                  Entidad o señalado consultado:{' '}
                  <span className="text-[var(--editorial-ink)]">{activeSeries.subjectEntity}</span>
                </p>
              )}
            </div>

            {/* Contador "Días sin respuesta" */}
            <aside className="lg:col-span-4 p-6 sm:p-8 bg-[var(--editorial-surface-subtle)] flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-muted)] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--editorial-primary)]" aria-hidden="true" />
                  <span>Contador de rendición de cuentas</span>
                </p>

                {counter.hasStartDate ? (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className={`font-display text-6xl sm:text-7xl font-extrabold font-tabular leading-none ${
                          counter.active
                            ? 'text-[var(--editorial-primary)]'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {counter.days}
                      </span>
                      <span className="font-display text-sm font-extrabold uppercase tracking-wider text-[var(--editorial-ink)]">
                        {counter.days === 1 ? 'día' : 'días'}{' '}
                        {counter.active ? 'sin respuesta' : 'hasta recibir respuesta'}
                      </span>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-[var(--editorial-border)] text-xs font-tabular text-[var(--editorial-muted)]">
                      <p>Preguntas enviadas: {counter.sentDateLabel}</p>
                      {counter.stopped ? (
                        <p className="text-emerald-800 dark:text-emerald-300 font-semibold">
                          Respuesta registrada: {counter.responseDateLabel} (contador detenido)
                        </p>
                      ) : (
                        <p className="text-[var(--editorial-primary)] dark:text-[#FCA5A5] font-semibold">
                          Seguimiento activo · sin respuesta registrada al día de hoy
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 space-y-1.5">
                    <p className="font-display text-xl font-extrabold uppercase text-[var(--editorial-ink)]">
                      Sin cuestionario fechado aún
                    </p>
                    <p className="font-editorial text-xs text-[var(--editorial-muted)] leading-relaxed">
                      Cuando la dirección registre la fecha en que se enviaron preguntas, el contador «Días sin respuesta» iniciará automáticamente.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--editorial-border)] text-center">
                <div className="p-2 bg-[var(--editorial-surface)] border border-[var(--editorial-border)]">
                  <p className="font-display text-xl font-extrabold font-tabular text-[var(--editorial-ink)]">
                    {relatedPosts.length}
                  </p>
                  <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                    Artículos
                  </p>
                </div>
                <div className="p-2 bg-[var(--editorial-surface)] border border-[var(--editorial-border)]">
                  <p className="font-display text-xl font-extrabold font-tabular text-[var(--editorial-ink)]">
                    {documents.length}
                  </p>
                  <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                    Documentos
                  </p>
                </div>
                <div className="p-2 bg-[var(--editorial-surface)] border border-[var(--editorial-border)]">
                  <p className="font-display text-xl font-extrabold font-tabular text-[var(--editorial-ink)]">
                    {timeline.length}
                  </p>
                  <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                    Hitos
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Línea de tiempo y Documentos */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Línea de tiempo */}
          <section className="lg:col-span-7 space-y-4">
            <SectionHeader
              kicker="Cronología verificada"
              title="Línea de tiempo del caso"
            />
            {timeline.length === 0 ? (
              <div className="p-6 border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-sm font-editorial text-[var(--editorial-muted)]">
                Aún no se han cargado hitos cronológicos en este expediente.
              </div>
            ) : (
              <ol className="border border-[var(--editorial-border)] bg-[var(--editorial-surface)] divide-y divide-[var(--editorial-border)]">
                {timeline.map((item, idx) => (
                  <li key={item.id || idx} className="p-5 flex gap-4 items-start">
                    <div className="shrink-0 w-24 pt-0.5">
                      <span className="inline-flex items-center gap-1 font-tabular text-[11px] font-bold uppercase text-[var(--editorial-primary)]">
                        <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{item.date || `#${idx + 1}`}</span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                        {item.title}
                      </h3>
                      {item.detail && (
                        <p className="font-editorial text-sm text-[var(--editorial-muted)] leading-relaxed whitespace-pre-line">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Documentos del expediente */}
          <section className="lg:col-span-5 space-y-4">
            <SectionHeader
              kicker="Archivo probatorio"
              title="Documentos públicos"
            />
            {documents.length === 0 ? (
              <div className="p-6 border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-sm font-editorial text-[var(--editorial-muted)]">
                No hay documentos adjuntos publicados en este expediente todavía.
              </div>
            ) : (
              <div className="border border-[var(--editorial-border)] bg-[var(--editorial-surface)] divide-y divide-[var(--editorial-border)]">
                {documents.map((docItem, idx) => {
                  const safeUrl = sanitizeExternalUrl(docItem.url || '');
                  return (
                    <div key={docItem.id || idx} className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="font-display text-sm font-extrabold uppercase tracking-tight text-[var(--editorial-ink)] flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[var(--editorial-primary)] shrink-0" aria-hidden="true" />
                          <span className="break-words">{docItem.title}</span>
                        </p>
                        {(docItem.kind || docItem.date) && (
                          <p className="font-tabular text-[11px] text-[var(--editorial-muted)]">
                            {[docItem.kind, docItem.date].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] text-[var(--editorial-primary)] font-display text-[11px] font-extrabold uppercase tracking-wider shrink-0 transition-colors"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Artículos relacionados */}
        <section className="space-y-5 pt-4 border-t border-[var(--editorial-border)]">
          <SectionHeader
            kicker="Entregas publicadas"
            title="Artículos relacionados con este expediente"
            action={
              <span className="font-tabular text-xs font-bold uppercase text-[var(--editorial-muted)]">
                {relatedPosts.length} {relatedPosts.length === 1 ? 'entrega' : 'entregas'}
              </span>
            }
          />
          {relatedPosts.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" aria-hidden="true" />}
              title="Sin artículos publicados en este expediente"
              description="Cuando la redacción publique entregas vinculadas a esta serie, aparecerán automáticamente aquí."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedPosts.map((post) => (
                <ArticleCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>
      </main>
    );
  }

  // Índice general (/expedientes)
  const filteredSeries = useMemo(() => {
    if (statusFilter === 'all') return seriesList;
    return seriesList.filter((s) => resolveCaseStatus(s) === statusFilter);
  }, [seriesList, statusFilter]);

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-8 sm:py-12 space-y-10 animate-fade-up`}>
      <section className="border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] overflow-hidden">
        <TricolorHairline />
        <div className="p-6 sm:p-10 space-y-4">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            Investigación con seguimiento · Flandes, Tolima
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none text-[var(--editorial-ink)]">
            Expedientes abiertos
          </h1>
          <p className="font-editorial text-base sm:text-lg text-[var(--editorial-muted)] max-w-3xl leading-relaxed">
            Seguimiento documental de casos e investigaciones de {siteConfig.siteName}: cada expediente reúne su cronología, los documentos públicos que lo respaldan, las notas relacionadas y el contador de días sin respuesta desde que se envían preguntas formales.
          </p>

          <div className="pt-2 flex flex-wrap gap-2">
            {(
              [
                ['all', `Todos (${seriesList.length})`],
                ['open', `Abiertos (${seriesList.filter((s) => resolveCaseStatus(s) === 'open').length})`],
                ['answered', `Respondidos (${seriesList.filter((s) => resolveCaseStatus(s) === 'answered').length})`],
                ['closed', `Cerrados (${seriesList.filter((s) => resolveCaseStatus(s) === 'closed').length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3.5 py-1.5 border font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  statusFilter === key
                    ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)] text-white'
                    : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] text-[var(--editorial-ink)] hover:border-[var(--editorial-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filteredSeries.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="w-6 h-6" aria-hidden="true" />}
          title={
            seriesList.length === 0
              ? 'Aún no hay expedientes abiertos publicados'
              : 'Sin expedientes en este estado'
          }
          description={
            seriesList.length === 0
              ? 'Desde el panel de administración (Categorías y series) la dirección puede abrir expedientes con cronología, documentos y contador de días sin respuesta.'
              : 'Prueba seleccionar otro filtro para consultar el archivo de expedientes.'
          }
          action={
            statusFilter !== 'all' ? (
              <EditorialButton variant="secondary" onClick={() => setStatusFilter('all')}>
                Ver todos los expedientes
              </EditorialButton>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSeries.map((ser) => {
            const status = resolveCaseStatus(ser);
            const statusInfo = STATUS_META[status];
            const StatusIcon = statusInfo.icon;
            const counter = computeDaysWithoutResponse(ser.questionsSentAt, ser.responseReceivedAt);
            const postCount = publishedPosts.filter((p) => p.seriesId === ser.id).length;
            const docCount = Array.isArray(ser.documents) ? ser.documents.length : 0;

            return (
              <article
                key={ser.id}
                className="border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] overflow-hidden flex flex-col justify-between hover:border-[var(--editorial-primary)] transition-colors group"
              >
                <div>
                  {ser.coverImage ? (
                    <div className="aspect-[16/7] overflow-hidden border-b border-[var(--editorial-border)] bg-neutral-900">
                      <img
                        src={ser.coverImage}
                        alt={ser.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[16/7] border-b border-[var(--editorial-border)]">
                      <TypographicCover
                        variant="article"
                        headline={ser.title}
                        kicker={`Expediente · ${statusInfo.label}`}
                        compact
                        themeStyle="ink"
                        className="w-full h-full"
                      />
                    </div>
                  )}

                  <div className="p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border font-display text-[10.5px] font-extrabold uppercase tracking-[0.14em] ${statusInfo.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3 shrink-0" aria-hidden={true} />
                        <span>{statusInfo.label}</span>
                      </span>

                      {counter.hasStartDate && (
                        <span
                          className={`font-tabular text-xs font-extrabold uppercase ${
                            counter.active
                              ? 'text-[var(--editorial-primary)]'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {counter.active
                            ? `${counter.days} ${counter.days === 1 ? 'día' : 'días'} sin respuesta`
                            : `Respondido (${counter.days}d)`}
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight leading-snug text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)] transition-colors">
                      <a
                        href={`/expediente/${ser.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/expediente/${ser.slug}`);
                        }}
                      >
                        {ser.title}
                      </a>
                    </h2>

                    {ser.description && (
                      <p className="font-editorial text-sm text-[var(--editorial-muted)] line-clamp-3 leading-relaxed">
                        {ser.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] flex items-center justify-between gap-3">
                  <span className="font-tabular text-xs text-[var(--editorial-muted)]">
                    {postCount} {postCount === 1 ? 'artículo' : 'artículos'} · {docCount}{' '}
                    {docCount === 1 ? 'documento' : 'documentos'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/expediente/${ser.slug}`)}
                    className="inline-flex items-center gap-1 font-display text-xs font-extrabold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
                  >
                    <span>Abrir expediente</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
