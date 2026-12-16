import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Lock, Send, ShieldAlert } from 'lucide-react';
import { checkActionCooldown, generateSpamChallenge, markActionCooldown } from '../lib/appCheck';
import { db } from '../lib/firebase';
import { generateId } from '../lib/utils';
import { EDITORIAL_REGIONS } from './TolimaColombiaMap';
import { TricolorHairline } from './TolimaAccents';
import {
  EditorialButton,
  EditorialNotice,
  editorialInputClass,
} from './ui/EditorialPrimitives';

export const SecureTipDropboxPage: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [region, setRegion] = useState('');
  const [contactOptional, setContactOptional] = useState('');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [websiteTrap, setWebsiteTrap] = useState('');
  const challenge = useMemo(() => generateSpamChallenge(), []);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setSentId(null);

    if (websiteTrap.trim()) {
      setSentId('recibido');
      return;
    }

    const cd = checkActionCooldown('editorial_tip', 30000);
    if (!cd.allowed) {
      setErrMsg(`Espera ${cd.remainingSec} segundos antes de enviar otro reporte confidencial.`);
      return;
    }

    const cleanSubject = subject.trim().slice(0, 200);
    const cleanDetails = details.trim().slice(0, 5000);
    const cleanRegion = region.trim().slice(0, 80);
    const cleanContact = contactOptional.trim().slice(0, 200);
    const cleanAttachment = attachmentNote.trim().slice(0, 500);

    if (cleanSubject.length < 3) {
      setErrMsg('El asunto debe tener al menos 3 caracteres.');
      return;
    }
    if (cleanDetails.length < 10) {
      setErrMsg('Describe la pista o denuncia periodística con al menos 10 caracteres.');
      return;
    }
    if (Number(challengeAnswer.trim()) !== challenge.expectedAnswer) {
      setErrMsg('Verifica la suma de control antispam.');
      return;
    }

    setSubmitting(true);
    try {
      const tipId = generateId('tip');
      await setDoc(doc(db, 'editorial_tips', tipId), {
        id: tipId,
        subject: cleanSubject,
        details: cleanDetails,
        ...(cleanRegion ? { region: cleanRegion } : {}),
        ...(cleanContact ? { contactOptional: cleanContact } : {}),
        ...(cleanAttachment ? { attachmentNote: cleanAttachment } : {}),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      markActionCooldown('editorial_tip');
      setSentId(tipId);
      setSubject('');
      setDetails('');
      setRegion('');
      setContactOptional('');
      setAttachmentNote('');
      setChallengeAnswer('');
    } catch {
      setErrMsg('No se pudo registrar la información en el buzón seguro. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6 animate-fade-up">
      <section className="tolima-weave-bg editorial-broadsheet-grain rounded-3xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-sm">
        <TricolorHairline />
        <div className="p-6 sm:p-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Canal reservado de redacción</span>
            <span aria-hidden="true" className="text-[var(--editorial-muted)]">·</span>
            <span>Reserva de fuente</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight">
            Buzón seguro de pistas editoriales
          </h1>
          <p className="font-editorial text-base text-[var(--editorial-muted)] leading-relaxed">
            Comparte documentos públicos, alertas territoriales, casos de corrupción, vulneraciones laborales o ambientales para evaluación periodística. Este canal solo es visible para la dirección editorial; no exige registro ni nombre.
          </p>
        </div>
      </section>

      <section aria-label="Cómo funciona el buzón seguro" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-1.5">
          <p className="font-tabular text-xs font-extrabold text-[var(--editorial-primary)]">01 · Qué enviar</p>
          <p className="font-display text-sm font-extrabold uppercase tracking-tight">Pistas verificables</p>
          <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
            Contratos públicos, documentos comunitarios, alertas ambientales o testimonios con fecha y entidad.
          </p>
        </article>
        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-1.5">
          <p className="font-tabular text-xs font-extrabold text-[var(--editorial-primary)]">02 · Reserva total</p>
          <p className="font-display text-sm font-extrabold uppercase tracking-tight">Sin registro obligatorio</p>
          <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
            No necesitas crear cuenta ni dejar correo. Solo comparte contacto si autorizas respuesta editorial.
          </p>
        </article>
        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-4 space-y-1.5">
          <p className="font-tabular text-xs font-extrabold text-[var(--editorial-primary)]">03 · Seguimiento</p>
          <p className="font-display text-sm font-extrabold uppercase tracking-tight">Revisión directa</p>
          <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
            La dirección editorial recibe un código de trazabilidad para contrastar la información recibida.
          </p>
        </article>
      </section>

      <EditorialNotice tone="info">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs leading-relaxed">
            <p className="font-display font-bold uppercase tracking-wider">
              Recomendaciones de seguridad digital para fuentes en Colombia
            </p>
            <p>
              Evita enviar información sensible desde computadores institucionales o redes Wi-Fi de tu lugar de trabajo. Si deseas mantener anonimato total, deja vacío el campo de contacto y remite únicamente hechos verificables o enlaces a documentos públicos.
            </p>
          </div>
        </div>
      </EditorialNotice>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-4"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={websiteTrap}
          onChange={(e) => setWebsiteTrap(e.target.value)}
          className="hidden"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="tip-subject" className="block font-display text-xs font-bold uppercase mb-1.5">
              Asunto o tema de investigación *
            </label>
            <input
              id="tip-subject"
              type="text"
              required
              minLength={3}
              maxLength={200}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ej. Presuntas irregularidades en contratación vial..."
              className={editorialInputClass}
            />
          </div>

          <div>
            <label htmlFor="tip-region" className="block font-display text-xs font-bold uppercase mb-1.5">
              Territorio o subregión (opcional)
            </label>
            <select
              id="tip-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className={editorialInputClass}
            >
              <option value="">Seleccionar territorio (opcional)</option>
              {EDITORIAL_REGIONS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tip-contact" className="block font-display text-xs font-bold uppercase mb-1.5">
              Contacto seguro opcional (Signal / correo)
            </label>
            <input
              id="tip-contact"
              type="text"
              maxLength={200}
              value={contactOptional}
              onChange={(e) => setContactOptional(e.target.value)}
              placeholder="Opcional: alias o canal de respuesta"
              className={editorialInputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="tip-details" className="block font-display text-xs font-bold uppercase mb-1.5">
            Hechos, fechas, entidades involucradas y contexto *
          </label>
          <textarea
            id="tip-details"
            required
            rows={6}
            minLength={10}
            maxLength={5000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe con precisión qué ocurrió, cuándo, qué entidades o contratos están relacionados y cómo podría contrastarse..."
            className={editorialInputClass}
          />
        </div>

        <div>
          <label htmlFor="tip-attachment" className="block font-display text-xs font-bold uppercase mb-1.5">
            Referencia de documentos, folios o enlaces públicos (opcional)
          </label>
          <input
            id="tip-attachment"
            type="text"
            maxLength={500}
            value={attachmentNote}
            onChange={(e) => setAttachmentNote(e.target.value)}
            placeholder="Número de proceso SECOP, radicado, enlace público o descripción de pruebas..."
            className={editorialInputClass}
          />
        </div>

        <div>
          <label htmlFor="tip-spam" className="block font-display text-xs font-bold uppercase mb-1.5">
            Verificación antispam: {challenge.question}
          </label>
          <input
            id="tip-spam"
            type="text"
            inputMode="numeric"
            required
            value={challengeAnswer}
            onChange={(e) => setChallengeAnswer(e.target.value)}
            placeholder="Resultado"
            className={`${editorialInputClass} w-40`}
          />
        </div>

        {errMsg && <EditorialNotice tone="error">{errMsg}</EditorialNotice>}

        {sentId && (
          <EditorialNotice tone="success">
            <p className="font-display font-bold uppercase tracking-wider">
              Pista recibida en buzón reservado
            </p>
            <p className="mt-1 text-xs">
              Código de registro interno: <strong className="font-tabular">{sentId}</strong>. La dirección editorial revisará la pertinencia y trazabilidad documental de tu envío.
            </p>
          </EditorialNotice>
        )}

        <EditorialButton type="submit" disabled={submitting} size="lg">
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{submitting ? 'Enviando al buzón...' : 'Enviar al buzón seguro'}</span>
        </EditorialButton>
      </form>
    </main>
  );
};
