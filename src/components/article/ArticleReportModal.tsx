import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { checkActionCooldown, generateSpamChallenge, markActionCooldown } from '../../lib/appCheck';
import { db } from '../../lib/firebase';
import { generateId } from '../../lib/utils';
import {
  EditorialButton,
  EditorialModal,
  EditorialNotice,
  editorialInputClass,
} from '../ui/EditorialPrimitives';

interface ArticleReportModalProps {
  open: boolean;
  onClose: () => void;
  postId: string;
  postTitle: string;
  isAuthenticated: boolean;
}

export const ArticleReportModal: React.FC<ArticleReportModalProps> = ({
  open,
  onClose,
  postId,
  postTitle,
  isAuthenticated,
}) => {
  const [reportReason, setReportReason] = useState('Información inexacta o descontextualizada');
  const [reportDetails, setReportDetails] = useState('');
  const [reportName, setReportName] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportHoneypot, setReportHoneypot] = useState('');
  const [reportChallengeSeed, setReportChallengeSeed] = useState(0);
  const reportChallenge = useMemo(() => generateSpamChallenge(), [reportChallengeSeed]);
  const [reportChallengeAns, setReportChallengeAns] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportErr, setReportErr] = useState('');
  const [reportDone, setReportDone] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportErr('');
    setReportDone('');
    if (reportHoneypot.trim()) {
      setReportDone('Denuncia enviada al equipo de administración para revisión.');
      return;
    }
    const cd = checkActionCooldown(`report_${postId}`, 30000);
    if (!cd.allowed) {
      setReportErr(`Espera ${cd.remainingSec} segundos antes de enviar otro reporte.`);
      return;
    }
    const cleanName = reportName.trim().slice(0, 120);
    const cleanEmail = reportEmail.trim().slice(0, 200);
    const cleanDetails = reportDetails.trim().slice(0, 3000);
    if (cleanName.length < 2) {
      setReportErr('Ingresa tu nombre (mínimo 2 caracteres).');
      return;
    }
    if (cleanEmail.length < 5 || !cleanEmail.includes('@')) {
      setReportErr('Ingresa un correo electrónico válido.');
      return;
    }
    if (cleanDetails.length < 5) {
      setReportErr('Describe el motivo del reporte con al menos 5 caracteres.');
      return;
    }
    if (!isAuthenticated && Number(reportChallengeAns.trim()) !== reportChallenge.expectedAnswer) {
      setReportErr('Verifica la respuesta de control antispam.');
      return;
    }

    setReportSubmitting(true);
    try {
      const id = generateId('rep');
      await setDoc(doc(db, 'reports_and_rectifications', id), {
        id,
        type: 'denuncia',
        postId,
        postTitle: postTitle.slice(0, 220),
        reporterName: cleanName,
        reporterEmail: cleanEmail,
        reason: reportReason.slice(0, 200),
        details: cleanDetails,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      markActionCooldown(`report_${postId}`);
      setReportDone('Denuncia enviada al equipo de administración para revisión.');
      setReportDetails('');
      setReportChallengeAns('');
      setReportChallengeSeed((n) => n + 1);
      setTimeout(() => {
        onClose();
        setReportDone('');
      }, 1500);
    } catch {
      setReportErr('No se pudo enviar el reporte en este momento. Intenta nuevamente.');
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      kicker="Transparencia editorial"
      title="Denunciar contenido"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          name="report_hp"
          tabIndex={-1}
          autoComplete="off"
          value={reportHoneypot}
          onChange={(e) => setReportHoneypot(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Motivo</label>
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className={editorialInputClass}
          >
            <option>Información inexacta o descontextualizada</option>
            <option>Solicitud de rectificación o derecho a réplica</option>
            <option>Infracción de derechos de autor</option>
            <option>Discurso de odio o acoso</option>
          </select>
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Tu nombre</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={reportName}
            onChange={(e) => setReportName(e.target.value)}
            className={editorialInputClass}
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Tu correo</label>
          <input
            type="email"
            required
            minLength={5}
            maxLength={200}
            value={reportEmail}
            onChange={(e) => setReportEmail(e.target.value)}
            className={editorialInputClass}
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Detalles</label>
          <textarea
            required
            rows={3}
            minLength={5}
            maxLength={3000}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Describe el problema o la rectificación solicitada..."
            className={editorialInputClass}
          />
        </div>
        {!isAuthenticated && (
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1">
              Verificación antispam: {reportChallenge.question}
            </label>
            <input
              type="number"
              required
              inputMode="numeric"
              value={reportChallengeAns}
              onChange={(e) => setReportChallengeAns(e.target.value)}
              placeholder="Respuesta numérica"
              className={editorialInputClass}
            />
          </div>
        )}
        {reportErr && <EditorialNotice tone="error">{reportErr}</EditorialNotice>}
        <EditorialButton type="submit" disabled={reportSubmitting} className="w-full">
          {reportSubmitting ? 'Enviando reporte...' : 'Enviar reporte a administración'}
        </EditorialButton>
        {reportDone && <EditorialNotice tone="success">{reportDone}</EditorialNotice>}
      </form>
    </EditorialModal>
  );
};
