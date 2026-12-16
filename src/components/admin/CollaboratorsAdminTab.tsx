import React, { useMemo, useState } from 'react';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Lock, MessageSquare, Search, Star, Users } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { calculateAdultAgeFromBirthYear, sanitizeExternalUrl } from '../../lib/utils';
import {
  CollaboratorPublic,
  CollaboratorSettings,
  Post,
  UserAccount,
} from '../../types/editorial';
import { EditorialModal, EmptyState, FilterChip, editorialInputClass } from '../ui/EditorialPrimitives';
import { VerifiedBadge } from '../VerifiedBadge';

interface CollaboratorsAdminTabProps {
  allCollaborators: CollaboratorPublic[];
  allPostsForAdmin: Post[];
  adminUid: string;
  adminActorName: string;
  onNavigate: (path: string) => void;
  onNotify: (msg: string) => void;
  onOpenDm?: (collab: CollaboratorPublic) => void;
  extraLifecycleNode?: React.ReactNode;
}

export const CollaboratorsAdminTab: React.FC<CollaboratorsAdminTabProps> = ({
  allCollaborators,
  allPostsForAdmin,
  adminUid,
  adminActorName,
  onNavigate,
  onNotify,
  onOpenDm,
  extraLifecycleNode,
}) => {
  const [collabSearch, setCollabSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');
  const [inspectedCollab, setInspectedCollab] = useState<{
    publicDoc: CollaboratorPublic;
    settings: CollaboratorSettings | null;
    userDoc: UserAccount | null;
    loading: boolean;
  } | null>(null);

  const statusCounts = useMemo(() => {
    let active = 0;
    let pending = 0;
    let suspended = 0;
    for (const c of allCollaborators) {
      if (c.status === 'active') active += 1;
      else if (c.status === 'suspended') suspended += 1;
      else pending += 1;
    }
    return {
      all: allCollaborators.length,
      active,
      pending,
      suspended,
    };
  }, [allCollaborators]);

  const filteredCollaborators = useMemo(() => {
    const q = collabSearch.trim().toLowerCase();
    return allCollaborators.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.outletType || '').toLowerCase().includes(q) ||
        (c.status || '').toLowerCase().includes(q)
      );
    });
  }, [allCollaborators, collabSearch, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Red de colaboradores ({allCollaborators.length})
            </h2>
            <p className="text-xs text-[var(--editorial-muted)]">
              Aprueba, suspende, ordena el directorio público e inspecciona expedientes privados.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={collabSearch}
              onChange={(e) => setCollabSearch(e.target.value)}
              placeholder="Buscar colaborador o estado..."
              aria-label="Buscar colaborador"
              className={`${editorialInputClass} !pl-10 min-h-[40px] py-2 text-xs`}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', `Todos (${statusCounts.all})`],
              ['active', `Activos (${statusCounts.active})`],
              ['pending', `Pendientes (${statusCounts.pending})`],
              ['suspended', `Suspendidos (${statusCounts.suspended})`],
            ] as const
          ).map(([st, label]) => (
            <FilterChip key={st} active={statusFilter === st} onClick={() => setStatusFilter(st)}>
              {label}
            </FilterChip>
          ))}
        </div>
      </div>

      {filteredCollaborators.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" aria-hidden="true" />}
          title="Sin colaboradores que coincidan"
          description={
            collabSearch
              ? 'No hay perfiles que coincidan con tu búsqueda.'
              : 'Aún no hay colaboradores registrados con código de invitación.'
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] font-display text-[11px] uppercase tracking-wider text-[var(--editorial-muted)]">
              <tr>
                <th className="px-4 py-3">Medio / Periodista</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Directorio público</th>
                <th className="px-4 py-3 text-right">Notas</th>
                <th className="px-4 py-3 text-right">Gestión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--editorial-border)]">
              {filteredCollaborators.map((col) => {
                const count = allPostsForAdmin.filter((p) => p.authorId === col.uid).length;
                return (
                  <tr key={col.uid} className="hover:bg-[var(--editorial-surface-subtle)]/55 transition-colors">
                    <td className="px-4 py-3 font-semibold">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/colaborador/${col.uid}`)}
                        className="inline-flex items-center gap-2 hover:text-[var(--editorial-primary)] cursor-pointer text-left"
                      >
                        <span
                          aria-hidden="true"
                          className="w-7 h-7 rounded-full bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)] font-display text-[11px] font-extrabold uppercase flex items-center justify-center shrink-0 border border-[var(--editorial-primary)]/20"
                        >
                          {(col.name || 'C').trim().slice(0, 2)}
                        </span>
                        <span>{col.name}</span>
                        {col.status === 'active' && <VerifiedBadge size="xs" />}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-[var(--editorial-muted)]">{col.outletType}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full border font-display text-[10px] font-bold uppercase ${
                          col.status === 'active'
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : col.status === 'suspended'
                            ? 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30'
                            : 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {col.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold uppercase">
                        <span
                          className={
                            col.showInDirectory
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-[var(--editorial-muted)]'
                          }
                        >
                          {col.showInDirectory ? 'Opt-in activo' : 'Sin opt-in'}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const nextHidden = !col.directoryHidden;
                              await updateDoc(doc(db, 'collaborators_public', col.uid), {
                                directoryHidden: nextHidden,
                                updatedAt: serverTimestamp(),
                              });
                              onNotify(nextHidden ? 'Ocultado del directorio.' : 'Visible en directorio.');
                            } catch {
                              onNotify('No se pudo actualizar visibilidad.');
                            }
                          }}
                          className={`px-2 py-0.5 rounded-full border cursor-pointer ${
                            col.directoryHidden ? 'border-red-500 text-red-600' : 'border-[var(--editorial-border)]'
                          }`}
                        >
                          {col.directoryHidden ? 'Ocultado' : 'Mostrar'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const nextFeat = !col.directoryFeatured;
                              await updateDoc(doc(db, 'collaborators_public', col.uid), {
                                directoryFeatured: nextFeat,
                                updatedAt: serverTimestamp(),
                              });
                              onNotify(nextFeat ? 'Marcado como destacado.' : 'Destacado retirado.');
                            } catch {
                              onNotify('No se pudo actualizar destacado.');
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border cursor-pointer ${
                            col.directoryFeatured
                              ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                              : 'border-[var(--editorial-border)]'
                          }`}
                        >
                          <Star className="w-3 h-3" aria-hidden="true" />
                          <span>{col.directoryFeatured ? 'Destacado' : 'Destacar'}</span>
                        </button>
                        <input
                          type="number"
                          aria-label={`Orden de ${col.name}`}
                          defaultValue={col.directoryOrder ?? 999}
                          min={-1000}
                          max={10000}
                          onBlur={async (e) => {
                            const val = Number(e.target.value);
                            if (!Number.isFinite(val) || val === (col.directoryOrder ?? 999)) return;
                            try {
                              await updateDoc(doc(db, 'collaborators_public', col.uid), {
                                directoryOrder: Math.max(-1000, Math.min(10000, Math.round(val))),
                                updatedAt: serverTimestamp(),
                              });
                              onNotify('Orden actualizado.');
                            } catch {
                              onNotify('No se pudo actualizar el orden.');
                            }
                          }}
                          className="w-16 px-2 py-0.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] font-tabular text-xs"
                          title="Orden en el directorio (menor primero)"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-tabular">{count}</td>
                    <td className="px-4 py-3 text-right space-x-2.5 text-xs font-display font-bold uppercase whitespace-nowrap">
                      {onOpenDm && col.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onOpenDm(col)}
                          className="inline-flex items-center gap-1 text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" aria-hidden="true" />
                          <span>Mensaje</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setInspectedCollab({
                            publicDoc: col,
                            settings: null,
                            userDoc: null,
                            loading: true,
                          });
                          try {
                            const [privSnap, userSnap] = await Promise.all([
                              getDoc(doc(db, 'collaborator_settings', col.uid)).catch(() => null),
                              getDoc(doc(db, 'users', col.uid)).catch(() => null),
                            ]);
                            setInspectedCollab({
                              publicDoc: col,
                              settings: privSnap?.exists()
                                ? (privSnap.data() as CollaboratorSettings)
                                : null,
                              userDoc: userSnap?.exists() ? (userSnap.data() as UserAccount) : null,
                              loading: false,
                            });
                          } catch {
                            setInspectedCollab((prev) => (prev ? { ...prev, loading: false } : null));
                          }
                        }}
                        className="text-[var(--editorial-primary)] hover:underline cursor-pointer"
                      >
                        Ficha privada
                      </button>
                      {col.status !== 'active' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const b = writeBatch(db);
                              b.update(doc(db, 'collaborators_public', col.uid), {
                                status: 'active',
                                updatedAt: serverTimestamp(),
                              });
                              b.update(doc(db, 'users', col.uid), {
                                status: 'active',
                                updatedAt: serverTimestamp(),
                              });
                              await b.commit();
                              await logAdminActivity(
                                adminUid,
                                adminActorName,
                                'Colaborador aprobado',
                                `Activado: ${col.name}`
                              );
                              onNotify(`Colaborador "${col.name}" aprobado.`);
                            } catch {
                              onNotify('No se pudo aprobar al colaborador.');
                            }
                          }}
                          className="text-emerald-600 hover:underline cursor-pointer"
                        >
                          Aprobar / Reactivar
                        </button>
                      )}
                      {col.status === 'active' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const b = writeBatch(db);
                              b.update(doc(db, 'collaborators_public', col.uid), {
                                status: 'suspended',
                                updatedAt: serverTimestamp(),
                              });
                              b.update(doc(db, 'users', col.uid), {
                                status: 'suspended',
                                updatedAt: serverTimestamp(),
                              });
                              await b.commit();
                              await logAdminActivity(
                                adminUid,
                                adminActorName,
                                'Colaborador suspendido',
                                `Suspendido: ${col.name}`
                              );
                              onNotify(`Colaborador "${col.name}" suspendido.`);
                            } catch {
                              onNotify('No se pudo suspender al colaborador.');
                            }
                          }}
                          className="text-amber-600 hover:underline cursor-pointer"
                        >
                          Suspender
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteDoc(doc(db, 'collaborators_public', col.uid));
                            await deleteDoc(doc(db, 'users', col.uid)).catch(() => undefined);
                            await logAdminActivity(
                              adminUid,
                              adminActorName,
                              'Colaborador eliminado',
                              `Eliminado: ${col.name}`
                            );
                            onNotify(`Colaborador "${col.name}" eliminado.`);
                          } catch {
                            onNotify('No se pudo eliminar al colaborador.');
                          }
                        }}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {extraLifecycleNode}

      {/* Modal de ficha privada de colaborador */}
      <EditorialModal
        open={Boolean(inspectedCollab)}
        onClose={() => setInspectedCollab(null)}
        kicker="Expediente privado (solo administración)"
        title={inspectedCollab?.publicDoc.name || 'Colaborador'}
        maxWidthClass="max-w-2xl"
      >
        {inspectedCollab &&
          (inspectedCollab.loading ? (
            <p className="text-sm text-[var(--editorial-muted)] py-6 text-center">
              Cargando información protegida...
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border)] p-4">
                <div>
                  <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                    Correo registrado
                  </span>
                  <span className="font-semibold">{inspectedCollab.userDoc?.email || 'No registrado'}</span>
                </div>
                <div>
                  <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                    UID y estado
                  </span>
                  <span className="font-tabular text-xs">
                    {inspectedCollab.publicDoc.uid} · {inspectedCollab.publicDoc.status}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                    Año de nacimiento / Edad
                  </span>
                  <span>
                    {inspectedCollab.settings?.birthYear
                      ? `${inspectedCollab.settings.birthYear} (${
                          calculateAdultAgeFromBirthYear(inspectedCollab.settings.birthYear) ?? '—'
                        } años)`
                      : 'Sin registrar'}
                    {inspectedCollab.settings?.showAge ? ' · Edad visible al público' : ' · Oculto'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-display uppercase text-[var(--editorial-muted)] block">
                    Ciudad y país
                  </span>
                  <span>
                    {[inspectedCollab.settings?.city, inspectedCollab.settings?.country]
                      .filter(Boolean)
                      .join(', ') || 'Sin registrar'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] p-4 space-y-2">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)]">
                  Perfil profesional y laboral
                </p>
                <p>
                  <strong>A qué se dedica:</strong> {inspectedCollab.settings?.profession || '—'}
                </p>
                <p>
                  <strong>Cargo actual:</strong> {inspectedCollab.settings?.jobTitle || '—'}
                </p>
                <p>
                  <strong>Organización / medio:</strong> {inspectedCollab.settings?.organization || '—'}
                </p>
                <p>
                  <strong>Biografía:</strong> {inspectedCollab.settings?.bio || '—'}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] p-4 space-y-2">
                <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Afiliación política declarada (Ley 1581 de 2012)</span>
                </p>
                <p>
                  <strong>Respuesta:</strong>{' '}
                  {inspectedCollab.settings?.politicalAffiliation === 'yes'
                    ? 'Sí'
                    : inspectedCollab.settings?.politicalAffiliation === 'no'
                    ? 'No'
                    : inspectedCollab.settings?.politicalAffiliation === 'prefer_not_to_say'
                    ? 'Prefiere no decirlo'
                    : 'Sin responder'}
                </p>
                {inspectedCollab.settings?.politicalAffiliation === 'yes' && (
                  <>
                    <div className="flex items-center gap-3">
                      {inspectedCollab.settings.politicalPartyLogoUrl && (
                        <img
                          src={sanitizeExternalUrl(inspectedCollab.settings.politicalPartyLogoUrl)}
                          alt="Logo movimiento político"
                          className="w-10 h-10 rounded-lg object-contain border border-[var(--editorial-border)] bg-white"
                        />
                      )}
                      <div>
                        <p>
                          <strong>Partido / Movimiento:</strong>{' '}
                          {inspectedCollab.settings.politicalPartyName || '—'}
                        </p>
                        <p className="text-xs text-[var(--editorial-muted)]">
                          <strong>Rol interno:</strong>{' '}
                          {inspectedCollab.settings.politicalPartyRole || 'No indicado'}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      Consentimiento expreso:{' '}
                      {inspectedCollab.settings.politicalConsentAccepted ? 'Aceptado' : 'No aceptado'}
                      {inspectedCollab.settings.politicalConsentAcceptedAt
                        ? ` · Fecha: ${new Date(
                            inspectedCollab.settings.politicalConsentAcceptedAt
                          ).toLocaleString('es-CO')}`
                        : ''}
                    </p>
                  </>
                )}
                <p className="text-xs text-[var(--editorial-muted)]">
                  Estado público:{' '}
                  {inspectedCollab.settings?.showPoliticalAffiliation
                    ? 'Visible en su ficha pública'
                    : 'Estrictamente privado'}
                </p>
              </div>
            </div>
          ))}
      </EditorialModal>
    </div>
  );
};
