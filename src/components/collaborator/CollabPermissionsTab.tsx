import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Send } from 'lucide-react';
import { checkActionCooldown, markActionCooldown } from '../../lib/appCheck';
import { db } from '../../lib/firebase';
import { generateId } from '../../lib/utils';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';

interface CollabPermissionsTabProps {
  uid: string;
  reporterName: string;
  reporterEmail: string;
}

export const CollabPermissionsTab: React.FC<CollabPermissionsTabProps> = ({
  uid,
  reporterName,
  reporterEmail,
}) => {
  const [permCategory, setPermCategory] = useState('Publicación directa sin pre-revisión');
  const [permDetails, setPermDetails] = useState('');
  const [permSending, setPermSending] = useState(false);
  const [permMsg, setPermMsg] = useState('');
  const [permErr, setPermErr] = useState('');

  const handlePermissionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setPermMsg('');
    setPermErr('');
    const cd = checkActionCooldown(`perm_req_${uid}`, 30000);
    if (!cd.allowed) {
      setPermErr(`Espera ${cd.remainingSec} segundos antes de enviar otra solicitud.`);
      return;
    }
    const cleanDetails = permDetails.trim().slice(0, 2800);
    if (cleanDetails.length < 10) {
      setPermErr('Explica brevemente tu solicitud (mínimo 10 caracteres).');
      return;
    }
    const cleanName = reporterName.trim().slice(0, 120);
    const cleanEmail = reporterEmail.trim().slice(0, 200);

    setPermSending(true);
    try {
      const id = generateId('req');
      await setDoc(doc(db, 'reports_and_rectifications', id), {
        id,
        type: 'rectificacion',
        reporterName: cleanName.length >= 2 ? cleanName : 'Colaborador',
        reporterEmail: cleanEmail.includes('@') ? cleanEmail : 'colaborador@revista.local',
        reason: `Solicitud de permisos: ${permCategory}`.slice(0, 200),
        details: `[UID: ${uid}] ${cleanDetails}`.slice(0, 3000),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      markActionCooldown(`perm_req_${uid}`);
      setPermDetails('');
      setPermMsg('Solicitud enviada al equipo de administración. Recibirás respuesta en tu bandeja editorial.');
    } catch {
      setPermErr('No se pudo registrar la solicitud en este momento.');
    } finally {
      setPermSending(false);
    }
  };

  return (
    <form
      onSubmit={handlePermissionRequest}
      className="max-w-2xl rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-5"
    >
      <div className="space-y-1 border-b border-[var(--editorial-border)] pb-4">
        <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
          Canal directo con administración
        </p>
        <h2 className="font-display text-2xl font-extrabold uppercase text-[var(--editorial-ink)]">
          Solicitar permisos o revisión editorial
        </h2>
        <p className="text-xs text-[var(--editorial-muted)] leading-relaxed">
          Solicita habilitación para publicación directa, asignación a series especiales o revisión prioritaria de tus entregas. Ningún colaborador puede auto-asignarse permisos sin aprobación del administrador.
        </p>
      </div>

      <div>
        <label className="block font-display text-xs font-bold uppercase tracking-wider mb-1">
          Tipo de solicitud
        </label>
        <select
          value={permCategory}
          onChange={(e) => setPermCategory(e.target.value)}
          className={editorialInputClass}
        >
          <option>Publicación directa sin pre-revisión</option>
          <option>Destacar firma en el directorio principal</option>
          <option>Crear o participar en serie especial / dossier</option>
          <option>Revisión prioritaria de artículo en cola</option>
          <option>Actualización o rectificación editorial</option>
        </select>
      </div>

      <div>
        <label className="block font-display text-xs font-bold uppercase tracking-wider mb-1">
          Justificación y detalles *
        </label>
        <textarea
          required
          rows={4}
          minLength={10}
          maxLength={2800}
          value={permDetails}
          onChange={(e) => setPermDetails(e.target.value)}
          placeholder="Explica tu solicitud, trayectoria o el enlace de la entrega que requiere revisión..."
          className={editorialInputClass}
        />
      </div>

      <EditorialButton type="submit" disabled={permSending}>
        <Send className="w-3.5 h-3.5" />
        <span>{permSending ? 'Enviando solicitud...' : 'Enviar solicitud a administración'}</span>
      </EditorialButton>

      {permErr && <EditorialNotice tone="error">{permErr}</EditorialNotice>}
      {permMsg && <EditorialNotice tone="success">{permMsg}</EditorialNotice>}
    </form>
  );
};
