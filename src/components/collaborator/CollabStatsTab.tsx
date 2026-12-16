import React, { useMemo, useState } from 'react';
import { BarChart3, Clock, Globe } from 'lucide-react';
import { motion } from 'motion/react';
import { AnalyticsEvent, Post } from '../../types/editorial';
import { EDITORIAL_EASE, useEditorialMotionDisabled } from '../ui/EditorialMotion';
import { EditorialModal } from '../ui/EditorialPrimitives';

interface CollabStatsTabProps {
  myPosts: Post[];
  ownAnalytics: AnalyticsEvent[];
  totalViews: number;
}

export const CollabStatsTab: React.FC<CollabStatsTabProps> = ({
  myPosts,
  ownAnalytics,
  totalViews,
}) => {
  const motionDisabled = useEditorialMotionDisabled();
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const formatBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; views: number }>();
    for (const p of myPosts) {
      const cur = map.get(p.type) || { count: 0, views: 0 };
      cur.count += 1;
      cur.views += p.viewCount || 0;
      map.set(p.type, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].views - a[1].views);
  }, [myPosts]);

  const drilldownMetrics = useMemo(() => {
    if (!selectedPost) return null;
    const events = ownAnalytics.filter((e) => e.postId === selectedPost.id);
    const totalSec = events.reduce((acc, e) => acc + (e.readDurationSec || 0), 0);
    const avgSec = events.length ? Math.round(totalSec / events.length) : 0;

    const buckets = [
      { label: '< 30 s', count: events.filter((e) => e.readDurationSec < 30).length },
      { label: '30 s - 2 min', count: events.filter((e) => e.readDurationSec >= 30 && e.readDurationSec < 120).length },
      { label: '2 - 5 min', count: events.filter((e) => e.readDurationSec >= 120 && e.readDurationSec < 300).length },
      { label: '5+ min', count: events.filter((e) => e.readDurationSec >= 300).length },
    ];

    const refs = new Map<string, number>();
    for (const ev of events) {
      const src = ev.referrerSource || 'directo';
      refs.set(src, (refs.get(src) || 0) + 1);
    }
    const topReferrers = Array.from(refs.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      sessions: events.length,
      avgSec,
      buckets,
      topReferrers,
    };
  }, [selectedPost, ownAnalytics]);

  return (
    <div className="space-y-6">
      {formatBreakdown.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {formatBreakdown.map(([fmt, stats]) => (
            <div
              key={fmt}
              className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-1"
            >
              <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
                Formato · {fmt}
              </p>
              <p className="font-display text-2xl font-extrabold font-tabular text-[var(--editorial-ink)]">
                {stats.views.toLocaleString('es-CO')}
              </p>
              <p className="text-xs text-[var(--editorial-muted)] font-tabular">
                {stats.count} {stats.count === 1 ? 'entrega' : 'entregas'}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold uppercase text-[var(--editorial-ink)]">
            Rendimiento por publicación
          </h3>
          <span className="text-xs text-[var(--editorial-muted)]">
            Haz clic en cualquier titular para ver retención y orígenes
          </span>
        </div>

        {myPosts.length === 0 ? (
          <p className="text-sm text-[var(--editorial-muted)]">Aún no hay métricas de lecturas registradas.</p>
        ) : (
          myPosts.map((p) => {
            const ratio = Math.min(1, (p.viewCount || 0) / Math.max(1, totalViews));
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPost(p)}
                className="w-full text-left space-y-1.5 group cursor-pointer rounded-xl p-2 -mx-2 hover:bg-[var(--editorial-surface-subtle)] transition-colors"
              >
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-semibold truncate max-w-md text-[var(--editorial-ink)] group-hover:text-[var(--editorial-primary)]">
                    {p.title}
                  </span>
                  <span className="font-tabular text-[var(--editorial-muted)] shrink-0">
                    {(p.viewCount || 0).toLocaleString('es-CO')} lecturas
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden bg-[var(--editorial-surface-subtle)]">
                  {motionDisabled ? (
                    <div
                      className="h-2 bg-[var(--editorial-primary)]"
                      style={{ width: `${Math.round(ratio * 100)}%` }}
                    />
                  ) : (
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: ratio }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
                      className="h-2 w-full origin-left bg-[var(--editorial-primary)] will-change-transform"
                    />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <EditorialModal
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        kicker="Analítica detallada"
        title={selectedPost?.title || ''}
        maxWidthClass="max-w-xl"
      >
        {selectedPost && drilldownMetrics && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
                <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                  Lecturas totales
                </span>
                <span className="font-display text-xl font-extrabold font-tabular">
                  {(selectedPost.viewCount || 0).toLocaleString('es-CO')}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
                <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                  Sesiones medidas
                </span>
                <span className="font-display text-xl font-extrabold font-tabular">
                  {drilldownMetrics.sessions}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
                <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                  Tiempo promedio
                </span>
                <span className="font-display text-xl font-extrabold font-tabular">
                  {drilldownMetrics.avgSec} s
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Permanencia de lectura</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {drilldownMetrics.buckets.map((b) => (
                  <div
                    key={b.label}
                    className="rounded-xl border border-[var(--editorial-border)] p-2.5 text-center"
                  >
                    <p className="text-[11px] font-display uppercase text-[var(--editorial-muted)]">{b.label}</p>
                    <p className="font-display text-lg font-extrabold font-tabular mt-0.5">{b.count}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Orígenes de tráfico</span>
              </h4>
              {drilldownMetrics.topReferrers.length === 0 ? (
                <p className="text-xs text-[var(--editorial-muted)] flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5" /> Sin sesiones registradas aún para esta publicación.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--editorial-border)] rounded-xl border border-[var(--editorial-border)]">
                  {drilldownMetrics.topReferrers.map(([src, count]) => (
                    <li key={src} className="px-3 py-2 flex justify-between text-xs">
                      <span className="font-medium">{src}</span>
                      <span className="font-tabular text-[var(--editorial-muted)]">{count} visitas</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </EditorialModal>
    </div>
  );
};
