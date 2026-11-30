import React, { useState } from 'react';
import { doc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { RefreshCw } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import { formatDateEs, generateRandomInviteCode, hashInviteCode, toDate } from '../../lib/utils';
import { InviteSecret, SiteConfig } from '../../types/editorial';
import { EditorialButton, SectionHeader, editorialInputClass } from '../ui/EditorialPrimitives';

interface InviteTabProps {
  inviteSecret: InviteSecret | null;
  cfgDraft: SiteConfig;
  setCfgDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  adminUid: string;
  adminActorName: string;
  onSaveConfig: (next: SiteConfig, msg: string, logAction?: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const InviteTab: React.FC<InviteTabProps> = ({
  inviteSecret,
  cfgDraft,
  setCfgDraft,
  adminUid,
  adminActorName,
  onSaveConfig,
  onNotify,
}) => {
  const [newInviteInput, setNewInviteInput] = useState('');
  const [inviteExpiresInput, setInviteExpiresInput] = useState('');

  const inviteIsExpired = Boolean(
    inviteSecret?.expiresAt && toDate(inviteSecret.expiresAt).getTime() <= Date.now()
  );

  const handleSaveInviteCode = async (rawCode: string, active: boolean) => {
    const clean = rawCode.trim();
    if (clean.length < 4) {
      onNotify('El código debe tener al menos 4 caracteres.');
      return;
    }

    let expiresTimestamp: Timestamp | undefined;
    if (inviteExpiresInput.trim()) {
      const parsed = new Date(inviteExpiresInput);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        onNotify('La fecha de expiración debe ser futura.');
        return;
      }
      expiresTimestamp = Timestamp.fromDate(parsed);
    }

    try {
      const newHash = await hashInviteCode(clean);
      const batch = writeBatch(db);
      if (inviteSecret?.codeHash && inviteSecret.codeHash !== newHash) {
        batch.delete(doc(db, 'invite_tokens', inviteSecret.codeHash));
      }
      batch.set(doc(db, 'invite_tokens', newHash), {
        active,
        ...(expiresTimestamp ? { expiresAt: expiresTimestamp } : {}),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'site_secrets', 'invite'), {
        plaintextCode: clean,
        codeHash: newHash,
        active,
        ...(expiresTimestamp ? { expiresAt: expiresTimestamp } : {}),
        updatedAt: serverTimestamp(),
        updatedBy: adminUid,
      });
      await batch.commit();
      await logAdminActivity(
        adminUid,
        adminActorName,
        'Código de invitación actualizado',
        expiresTimestamp
          ? `Nuevo código activado con vigencia hasta ${formatDateEs(expiresTimestamp, true)}.`
          : 'Nuevo código activado sin fecha de expiración.'
      );
      setNewInviteInput('');
      setInviteExpiresInput('');
      onNotify('Código de invitación actualizado. El código anterior dejó de funcionar de inmediato.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error al actualizar el código de invitación.');
    }
  };

  const handleToggleInviteActive = async () => {
    if (!inviteSecret || !inviteSecret.codeHash || inviteSecret.codeHash.length !== 64) {
      onNotify('Configura y guarda un código de invitación válido primero.');
      return;
    }
    try {
      const nextActive = !inviteSecret.active;
      const batch = writeBatch(db);
      batch.update(doc(db, 'invite_tokens', inviteSecret.codeHash), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'site_secrets', 'invite'), {
        active: nextActive,
        updatedAt: serverTimestamp(),
        updatedBy: adminUid,
      });
      await batch.commit();
      await logAdminActivity(
        adminUid,
        adminActorName,
        nextActive ? 'Código de invitación reactivado' : 'Código de invitación desactivado',
        `Estado cambiado a ${nextActive ? 'activo' : 'desactivado'}.`
      );
      onNotify(nextActive ? 'Código de invitación activado.' : 'Código de invitación desactivado.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo cambiar el estado del código.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
        <SectionHeader
          kicker="Acceso de redacción"
          title="Código de invitación"
          subtitle="Se almacena de forma privada. Al cambiarlo, el anterior deja de funcionar de inmediato sin afectar a colaboradores ya registrados."
        />

        <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
              Código vigente:
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-display text-xs font-bold uppercase ${
                !inviteSecret
                  ? 'bg-[var(--editorial-surface)] text-[var(--editorial-muted)]'
                  : inviteIsExpired
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : inviteSecret.active
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/15 text-red-700 dark:text-red-300'
              }`}
            >
              {!inviteSecret
                ? 'Sin configurar aún'
                : inviteIsExpired
                ? 'Expirado'
                : inviteSecret.active
                ? 'Activo'
                : 'Desactivado'}
            </span>
          </div>
          <p className="font-tabular text-2xl font-bold tracking-wider">
            {inviteSecret?.plaintextCode || '— Configura un código abajo —'}
          </p>
          {Boolean(inviteSecret?.expiresAt) && (
            <p className="text-xs text-[var(--editorial-muted)]">
              Vigencia hasta: <strong>{formatDateEs(inviteSecret?.expiresAt, true)}</strong>
            </p>
          )}
          {Boolean(inviteSecret?.updatedAt) && (
            <p className="text-xs text-[var(--editorial-muted)]">
              Última modificación: {formatDateEs(inviteSecret?.updatedAt, true)}
            </p>
          )}
          {inviteSecret && (
            <div className="pt-1">
              <EditorialButton variant="secondary" size="sm" onClick={handleToggleInviteActive}>
                {inviteSecret.active ? 'Desactivar código temporalmente' : 'Reactivar código'}
              </EditorialButton>
            </div>
          )}
        </div>

        <div className="space-y-3 pt-1">
          <label className="block font-display text-xs font-bold uppercase">
            Escribir nuevo código manual o generar uno aleatorio
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newInviteInput}
              onChange={(e) => setNewInviteInput(e.target.value)}
              placeholder="Mínimo 4 caracteres"
              className={`${editorialInputClass} flex-1 min-w-[200px] font-tabular`}
            />
            <EditorialButton
              variant="secondary"
              onClick={() => setNewInviteInput(generateRandomInviteCode())}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Generar aleatorio</span>
            </EditorialButton>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block font-display text-[11px] font-bold uppercase text-[var(--editorial-muted)] mb-1">
                Fecha de expiración opcional (deja vacío si no expira)
              </label>
              <input
                type="datetime-local"
                value={inviteExpiresInput}
                onChange={(e) => setInviteExpiresInput(e.target.value)}
                className={editorialInputClass}
              />
            </div>
            <EditorialButton onClick={() => handleSaveInviteCode(newInviteInput, true)}>
              Guardar y activar
            </EditorialButton>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-xl font-extrabold uppercase">
          Política editorial de colaboradores
        </h2>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={cfgDraft.autoApproveCollaborators}
            onChange={(e) =>
              setCfgDraft({ ...cfgDraft, autoApproveCollaborators: e.target.checked })
            }
            className="mt-1"
          />
          <span>
            <strong>Aprobación inmediata de colaboradores:</strong> Si está activado, quienes usen el código válido quedan activos de inmediato. Si está desactivado, requieren aprobación manual.
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={cfgDraft.autoPublishCollaborators}
            onChange={(e) =>
              setCfgDraft({ ...cfgDraft, autoPublishCollaborators: e.target.checked })
            }
            className="mt-1"
          />
          <span>
            <strong>Publicación directa sin filtros editoriales (por defecto):</strong> Si está activado, los colaboradores publican al instante. Si se desactiva, sus notas pasan por cola de revisión previa.
          </span>
        </label>
        <EditorialButton
          variant="ink"
          className="w-full"
          onClick={() =>
            onSaveConfig(
              cfgDraft,
              'Política de colaboradores actualizada.',
              'Política editorial de colaboradores actualizada'
            )
          }
        >
          Guardar política editorial
        </EditorialButton>
      </div>
    </div>
  );
};
