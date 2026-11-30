import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { downloadTextFile, formatDateEs, toDate } from '../../lib/utils';
import { AdminActivityLog } from '../../types/editorial';
import { EditorialButton, editorialInputClass } from '../ui/EditorialPrimitives';

interface ActivityLogTabProps {
  activityLogs: AdminActivityLog[];
}

export const ActivityLogTab: React.FC<ActivityLogTabProps> = ({ activityLogs }) => {
  const [search, setSearch] = useState('');
  const [actorFilter, setActorFilter] = useState('all');

  const actors = useMemo(() => {
    const set = new Set<string>();
    for (const l of activityLogs) {
      if (l.actorName) set.add(l.actorName);
    }
    return Array.from(set).sort();
  }, [activityLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((l) => {
      if (actorFilter !== 'all' && l.actorName !== actorFilter) return false;
      if (!q) return true;
      return `${l.action} ${l.detail} ${l.actorName}`.toLowerCase().includes(q);
    });
  }, [activityLogs, search, actorFilter]);

  const handleExportCsv = () => {
    const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const rows = [
      'fecha,responsable,accion,detalle',
      ...filtered.map((l) =>
        [
          esc(formatDateEs(l.createdAt, true)),
          esc(l.actorName),
          esc(l.action),
          esc(l.detail),
        ].join(',')
      ),
    ];
    downloadTextFile('bitacora-editorial.csv', rows.join('\n'), 'text/csv;charset=utf-8');
  };

  const handleExportJson = () => {
    const payload = filtered.map((l) => ({
      id: l.id,
      fecha: toDate(l.createdAt).toISOString(),
      responsable: l.actorName,
      actorUid: l.actorUid,
      accion: l.action,
      detalle: l.detail,
    }));
    downloadTextFile('bitacora-editorial.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  };

  return (
    <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold uppercase">
            Registro de actividad administrativa
          </h2>
          <p className="text-xs text-[var(--editorial-muted)] mt-0.5">
            Historial inmutable de acciones clave realizadas desde el panel de administración.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <EditorialButton variant="secondary" size="sm" onClick={handleExportCsv} disabled={filtered.length === 0}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar CSV</span>
          </EditorialButton>
          <EditorialButton variant="secondary" size="sm" onClick={handleExportJson} disabled={filtered.length === 0}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar JSON</span>
          </EditorialButton>
        </div>
      </div>

      {activityLogs.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por acción, detalle o responsable..."
              className={`${editorialInputClass} !pl-10`}
            />
          </div>
          <select
            aria-label="Filtrar por responsable"
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className={`${editorialInputClass} sm:w-56`}
          >
            <option value="all">Todos los responsables</option>
            {actors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--editorial-muted)]">
          Aún no hay eventos que coincidan en la bitácora.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] font-display text-[11px] uppercase tracking-wider text-[var(--editorial-muted)]">
              <tr>
                <th className="px-4 py-2.5">Fecha y hora</th>
                <th className="px-4 py-2.5">Responsable</th>
                <th className="px-4 py-2.5">Acción</th>
                <th className="px-4 py-2.5">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--editorial-border)]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--editorial-surface-subtle)]/55 transition-colors">
                  <td className="px-4 py-2.5 text-xs font-tabular whitespace-nowrap text-[var(--editorial-muted)]">
                    {formatDateEs(log.createdAt, true)}
                  </td>
                  <td className="px-4 py-2.5 text-xs font-semibold">{log.actorName}</td>
                  <td className="px-4 py-2.5 text-xs font-display font-bold uppercase text-[var(--editorial-primary)]">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--editorial-muted)]">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
