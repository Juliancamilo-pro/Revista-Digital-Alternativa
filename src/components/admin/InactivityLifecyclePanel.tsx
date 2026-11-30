import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  Clock,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import {
  computeInactivityState,
  purgeCollaboratorTrashDoc,
  restoreCollaboratorFromTrash,
  runClientInactivitySweep,
  softDeleteCollaboratorToTrash,
  toggleCollaboratorProtection,
} from '../../lib/inactivityLifecycle';
import { formatDateEs, toDate } from '../../lib/utils';
import {
  CollaboratorPublic,
  DeletedCollaboratorTrash,
  SiteConfig,
} from '../../types/editorial';
import { EditorialButton, EditorialNotice } from '../ui/EditorialPrimitives';

interface InactivityLifecyclePanelProps {
  collaborators: CollaboratorPublic[];
  trashList: DeletedCollaboratorTrash[];
  siteConfig: SiteConfig;
  adminUid: string;
  adminActorName: string;
  onNotify: (msg: string) => void;
}

export const InactivityLifecyclePanel: React.FC<InactivityLifecyclePanelProps> = ({
  collaborators,
  trashList,
  siteConfig,
  adminUid,
  adminActorName,
  onNotify,
}) => {
  const [runningSweep, setRunningSweep] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const monitoredRows = useMemo(() => {
    const now = new Date();
    return collaborators
      .filter((c) => c.status === 'active')
      .map((c) => ({
        collab: c,
        state: computeInactivityState(c, siteConfig, now),
      }))
      .sort((a, b) => b.state.daysInactive - a.state.daysInactive);
  }, [collaborators, siteConfig]);

  const counts = useMemo(() => {
    let protectedCount = 0;
    let notice30d = 0;
    let warning7d = 0;
    let dueCount = 0;
    for (const r of monitoredRows) {
      if (r.state.stage === 'protected') protectedCount += 1;
      else if (r.state.stage === 'notice_30d') notice30d += 1;
      else if (r.state.stage === 'warning_7d') warning7d += 1;
      else if (r.state.stage === 'due_for_deletion') dueCount += 1;
    }
    return { protectedCount, notice30d, warning7d, dueCount };
  }, [monitoredRows]);

  const handleRunSweep = async (autoDeleteDue: boolean) => {
    setRunningSweep(true);
    try {
      const res = await runClientInactivitySweep(
        collaborators,
        siteConfig,
        adminUid,
        adminActorName,
        { autoDeleteDue }
      );
      onNotify(
        `Revisión completada: ${res.noticesSent} avisos (30d), ${res.warningsSent} alertas urgentes (7d), ${res.movedToTrash} cuentas movidas a papelera.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo completar la revisión.');
    } finally {
      setRunningSweep(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--editorial-border)] pb-4">
        <div>
          <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
            Ciclo de inactividad ({siteConfig.inactivityDeletionDays || 60} días · Retención 30 días)
          </p>
          <h3 className="font-display text-xl font-extrabold uppercase tracking-tight">
            Depuración automática y protección de cuentas
          </h3>
          <p className="text-xs text-[var(--editorial-muted)] mt-1">
            Las cuentas protegidas jamás se depuran. Al mover una cuenta a papelera, sus artículos se reasignan sin perder archivo histórico.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EditorialButton
            variant="secondary"
            size="sm"
            disabled={runningSweep}
            onClick={() => handleRunSweep(false)}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningSweep ? 'animate-spin' : ''}`} />
            <span>Enviar avisos pendientes</span>
          </EditorialButton>
          <EditorialButton
            variant="danger"
            size="sm"
            disabled={runningSweep}
            onClick={() => handleRunSweep(true)}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Ejecutar depuración vencida</span>
          </EditorialButton>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
          <p className="font-display text-[10px] font-bold uppercase text-[var(--editorial-muted)]">Protegidas</p>
          <p className="font-tabular text-xl font-extrabold">{counts.protectedCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
          <p className="font-display text-[10px] font-bold uppercase text-[var(--editorial-muted)]">Aviso 30d</p>
          <p className="font-tabular text-xl font-extrabold text-amber-600">{counts.notice30d}</p>
        </div>
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
          <p className="font-display text-[10px] font-bold uppercase text-[var(--editorial-muted)]">Urgente 7d</p>
          <p className="font-tabular text-xl font-extrabold text-orange-600">{counts.warning7d}</p>
        </div>
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
          <p className="font-display text-[10px] font-bold uppercase text-[var(--editorial-muted)]">Vencidas</p>
          <p className="font-tabular text-xl font-extrabold text-red-600">{counts.dueCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3">
          <p className="font-display text-[10px] font-bold uppercase text-[var(--editorial-muted)]">En papelera</p>
          <p className="font-tabular text-xl font-extrabold">{trashList.length}</p>
        </div>
      </div>

      {/* Active monitoring list */}
      {monitoredRows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--editorial-border)] font-display uppercase tracking-wider text-[10px] text-[var(--editorial-muted)]">
              <tr>
                <th className="py-2 pr-3">Colaborador</th>
                <th className="py-2 pr-3">Última actividad</th>
                <th className="py-2 pr-3">Inactividad</th>
                <th className="py-2 pr-3">Estado</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--editorial-border)]">
              {monitoredRows.map(({ collab, state }) => (
                <tr key={collab.uid}>
                  <td className="py-2.5 pr-3 font-semibold">{collab.name}</td>
                  <td className="py-2.5 pr-3 font-tabular text-[var(--editorial-muted)]">
                    {formatDateEs(state.lastActivityDate)}
                  </td>
                  <td className="py-2.5 pr-3 font-tabular">
                    {state.daysInactive} / {state.deletionDays} días
                  </td>
                  <td className="py-2.5 pr-3 font-display font-bold uppercase">
                    {state.stage === 'protected' ? (
                      <span className="text-emerald-600">Protegida</span>
                    ) : state.stage === 'due_for_deletion' ? (
                      <span className="text-red-600">Vencida</span>
                    ) : state.stage === 'warning_7d' ? (
                      <span className="text-orange-600">Faltan {state.daysRemaining}d</span>
                    ) : state.stage === 'notice_30d' ? (
                      <span className="text-amber-600">Aviso 30d</span>
                    ) : (
                      <span className="text-[var(--editorial-muted)]">Al día</span>
                    )}
                  </td>
                  <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={busyUid === collab.uid}
                      onClick={async () => {
                        setBusyUid(collab.uid);
                        try {
                          await toggleCollaboratorProtection(
                            collab.uid,
                            !collab.protectedAccount,
                            adminUid,
                            adminActorName
                          );
                          onNotify(
                            !collab.protectedAccount
                              ? `${collab.name} marcada como cuenta protegida.`
                              : `Protección removida en ${collab.name}.`
                          );
                        } catch {
                          onNotify('No se pudo cambiar la protección.');
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] font-display font-bold uppercase cursor-pointer"
                    >
                      {collab.protectedAccount ? (
                        <>
                          <ShieldOff className="w-3 h-3" /> Quitar protección
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> Proteger
                        </>
                      )}
                    </button>

                    {!collab.protectedAccount && state.stage === 'due_for_deletion' && (
                      <button
                        type="button"
                        disabled={busyUid === collab.uid}
                        onClick={async () => {
                          setBusyUid(collab.uid);
                          try {
                            const res = await softDeleteCollaboratorToTrash(
                              collab,
                              'admin_manual',
                              siteConfig,
                              adminUid,
                              adminActorName
                            );
                            onNotify(
                              `${collab.name} enviada a papelera (${res.movedPostsCount} notas reasignadas).`
                            );
                          } catch {
                            onNotify('Error enviando la cuenta a papelera.');
                          } finally {
                            setBusyUid(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-500/50 text-red-600 font-display font-bold uppercase cursor-pointer hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="w-3 h-3" /> Enviar a papelera
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Papelera temporal */}
      {trashList.length > 0 && (
        <div className="pt-4 border-t border-[var(--editorial-border)] space-y-3">
          <h4 className="font-display text-sm font-extrabold uppercase tracking-wider flex items-center gap-2 text-[var(--editorial-primary)]">
            <AlertTriangle className="w-4 h-4" />
            <span>Papelera de retención de 30 días ({trashList.length})</span>
          </h4>
          <EditorialNotice tone="info">
            Las cuentas en papelera conservan sus notas reasignadas. Puedes restaurar su acceso o depurarlas definitivamente una vez vencido el plazo.
          </EditorialNotice>
          <div className="space-y-2">
            {trashList.map((item) => {
              const expired = toDate(item.purgeAfter).getTime() <= Date.now();
              return (
                <div
                  key={item.uid}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-sm">
                      {item.name} · <span className="font-mono text-xs">{item.email || item.uid}</span>
                    </p>
                    <p className="text-[var(--editorial-muted)]">
                      Motivo: {item.reason === 'inactivity_60d' ? 'Inactividad prolongada' : 'Decisión administrativa'} ·{' '}
                      Notas preservadas: {item.reassignedPostsCount} · Expira: {formatDateEs(item.purgeAfter)}{' '}
                      {expired ? '(Plazo vencido)' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <EditorialButton
                      size="sm"
                      variant="secondary"
                      disabled={busyUid === item.uid}
                      onClick={async () => {
                        setBusyUid(item.uid);
                        try {
                          await restoreCollaboratorFromTrash(item, adminUid, adminActorName);
                          onNotify(`${item.name} restaurado correctamente.`);
                        } catch {
                          onNotify('No se pudo restaurar al colaborador.');
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      <span>Restaurar</span>
                    </EditorialButton>
                    <EditorialButton
                      size="sm"
                      variant="danger"
                      disabled={busyUid === item.uid}
                      onClick={async () => {
                        setBusyUid(item.uid);
                        try {
                          await purgeCollaboratorTrashDoc(item, adminUid, adminActorName);
                          onNotify(`Registros de ${item.name} depurados definitivamente.`);
                        } catch {
                          onNotify('No se pudo purgar el registro.');
                        } finally {
                          setBusyUid(null);
                        }
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Purgar definitivo</span>
                    </EditorialButton>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
