import React, { useEffect, useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowRight,
  Bookmark,
  BookOpenCheck,
  Check,
  Compass,
  Copy,
  Download,
  FileCheck2,
  HeartHandshake,
  History,
  Lock,
  MapPin,
  Quote,
  Scale,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { checkActionCooldown, generateSpamChallenge, markActionCooldown } from '../lib/appCheck';
import { db } from '../lib/firebase';
import {
  ReaderHighlight,
  clearReaderHighlights,
  getReaderHighlights,
  removeReaderHighlight,
  subscribeReaderHighlights,
} from '../lib/readerHighlights';
import {
  ReadingHistoryItem,
  clearReadingHistory,
  getReadingHistory,
  removeReadingHistoryItem,
  subscribeReadingHistory,
} from '../lib/readingHistory';
import {
  downloadTextFile,
  generateId,
  generateRssXml,
  generateSitemapXml,
} from '../lib/utils';
import { ArticleCard } from './ArticleCard';
import { AuthorDossierCard } from './AuthorDossierCard';
import { EditorialImage } from './EditorialImage';
import { TricolorHairline } from './TolimaAccents';
import {
  EDITORIAL_CONTAINER_CLASS,
  EditorialButton,
  EditorialNotice,
  EmptyState,
  SectionHeader,
  editorialInputClass,
} from './ui/EditorialPrimitives';
import { EditorialStaggerGroup, EditorialStaggerItem } from './ui/EditorialMotion';

export const AboutPage: React.FC = () => {
  const { siteConfig, navigate } = useSite();
  const hasAbout = Boolean(siteConfig.aboutText?.trim());

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 space-y-10 animate-fade-up`}>
      <section className="max-w-5xl mx-auto tolima-weave-bg editorial-broadsheet-grain rounded-3xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-xs">
        <TricolorHairline />
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-4 flex flex-col justify-center">
            <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
              Identidad editorial · Hecho en el Tolima, para Colombia
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight headline-balance">
              Quiénes somos
            </h1>
            {hasAbout ? (
              <div className="editorial-prose text-base sm:text-lg leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-ink)]">
                {siteConfig.aboutText}
              </div>
            ) : (
              <div className="space-y-3 font-editorial text-base sm:text-lg text-[var(--editorial-ink)]/90 leading-relaxed">
                <p>
                  <strong>{siteConfig.siteName}</strong> es una plataforma de periodismo independiente nacida en Ibagué y articulada con reporteras, columnistas y medios comunitarios de distintas regiones de Colombia.
                </p>
                <p className="text-[var(--editorial-muted)] text-base">
                  Publicamos investigación documental, crónica territorial, análisis político, fotografía y pódcast con total independencia frente a pautas condicionadas o conglomerados corporativos.
                </p>
              </div>
            )}
          </div>
          <figure className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-neutral-900 border-t lg:border-t-0 lg:border-l border-[var(--editorial-border)] overflow-hidden">
            <EditorialImage
              src="/src/assets/images/tolima_andean_horizon_1797036772275.jpg"
              alt="Territorio andino del Tolima desde la Cordillera Central"
              fallbackTitle={siteConfig.siteName}
              fallbackCategory="Identidad editorial"
              width={800}
              height={540}
              className="w-full h-full object-cover"
            />
          </figure>
        </div>
      </section>

      <section className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
          <p className="font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Independencia editorial</span>
          </p>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
            Sin censura ni pauta condicionada
          </h2>
          <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
            Ningún actor político o anunciante revisa borradores, veta fuentes ni orienta titulares. Cada colaborador firma con transparencia.
          </p>
        </article>

        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
          <p className="font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)] flex items-center gap-1.5">
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>Vocación territorial</span>
          </p>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
            Del Tolima hacia todo el país
          </h2>
          <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
            Ponemos el foco en conflictos ambientales, memoria cultural, economías campesinas y agenda pública nacional desde la provincia.
          </p>
        </article>

        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-2.5">
          <p className="font-display text-xs font-extrabold uppercase tracking-widest text-[var(--editorial-primary)] flex items-center gap-1.5">
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Red colaborativa abierta</span>
          </p>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
            Pluralidad de formatos y voces
          </h2>
          <p className="text-sm font-editorial text-[var(--editorial-muted)] leading-relaxed">
            Integramos medios aliados, periodistas independientes, fotorreporteros y realizadores sonoros bajo un mismo estándar de verificación.
          </p>
        </article>
      </section>

      <div className="max-w-5xl mx-auto space-y-5">
        {siteConfig.authorLiabilityNotice?.trim() && (
          <EditorialNotice tone="info">{siteConfig.authorLiabilityNotice}</EditorialNotice>
        )}

        <div className="flex flex-wrap gap-3">
          <EditorialButton onClick={() => navigate('/como-trabajamos')}>
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>Cómo trabajamos</span>
          </EditorialButton>
          <EditorialButton variant="secondary" onClick={() => navigate('/colaboradores')}>
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Directorio de voces</span>
          </EditorialButton>
          <EditorialButton variant="secondary" onClick={() => navigate('/buzon-seguro')}>
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Buzón seguro</span>
          </EditorialButton>
          <EditorialButton variant="ghost" onClick={() => navigate('/apoyar')}>
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>Apoyar el proyecto</span>
          </EditorialButton>
        </div>
      </div>
    </main>
  );
};

export const HowWeWorkPage: React.FC = () => {
  const { siteConfig, navigate } = useSite();

  const workflowSteps = [
    {
      num: '01',
      title: 'Reportería en territorio',
      desc: 'Priorizamos hechos observables, escucha directa a comunidades y seguimiento documental en el Tolima y las regiones.',
    },
    {
      num: '02',
      title: 'Contraste y trazabilidad',
      desc: 'Verificamos cifras, contratos SECOP, actas públicas y descargos antes de aprobar cualquier publicación investigativa.',
    },
    {
      num: '03',
      title: 'Edición y género explícito',
      desc: 'Cada entrega identifica claramente si corresponde a crónica, análisis, investigación o columna de opinión firmada.',
    },
    {
      num: '04',
      title: 'Corrección pública abierta',
      desc: 'Toda rectificación o precisión factual se anota con fecha visible, garantizando derecho de réplica ciudadano.',
    },
  ];

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 animate-fade-up`}>
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-[var(--editorial-border)] pb-6">
          <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            Transparencia y rigor periodístico
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight headline-balance">
            Cómo trabajamos
          </h1>
          <p className="text-base text-[var(--editorial-muted)] max-w-[65ch]">
            Estándares editoriales, verificación de fuentes, financiación abierta y política de correcciones públicas de {siteConfig.siteName}.
          </p>
        </header>

        <section aria-label="Ciclo editorial" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {workflowSteps.map((step) => (
            <article
              key={step.num}
              className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 space-y-2"
            >
              <span className="font-tabular text-xs font-extrabold tracking-widest text-[var(--editorial-primary)]">
                {step.num}
              </span>
              <h2 className="font-display text-base font-extrabold uppercase tracking-tight text-[var(--editorial-ink)]">
                {step.title}
              </h2>
              <p className="text-xs font-editorial text-[var(--editorial-muted)] leading-relaxed">
                {step.desc}
              </p>
            </article>
          ))}
        </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
          <BookOpenCheck className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />
          <span>Criterios editoriales e independencia</span>
        </h2>
        {siteConfig.howWeWorkText?.trim() ? (
          <div className="text-base sm:text-lg leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-ink)]">
            {siteConfig.howWeWorkText}
          </div>
        ) : (
          <p className="text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
            Cada pieza publicada separa explícitamente los géneros (investigación, análisis, crónica, reportaje u opinión), identifica a sus autoras o medios firmantes y evita conflictos de interés corporativos.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />
          <span>Verificación y manejo de fuentes</span>
        </h2>
        {siteConfig.sourcesPolicyText?.trim() ? (
          <div className="text-base sm:text-lg leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-ink)]">
            {siteConfig.sourcesPolicyText}
          </div>
        ) : (
          <p className="text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
            Priorizamos documentos primarios, datos públicos contrastables y testimonios directos. Cuando una fuente requiere reserva por razones de seguridad, se explicita el criterio sin comprometer su integridad.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-3">
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
          <Scale className="w-5 h-5 text-[var(--editorial-primary)]" aria-hidden="true" />
          <span>Política de correcciones y fe de erratas</span>
        </h2>
        {siteConfig.correctionsPolicyText?.trim() ? (
          <div className="text-base sm:text-lg leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-ink)]">
            {siteConfig.correctionsPolicyText}
          </div>
        ) : (
          <p className="text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed">
            Cuando se detecta un error factual tras la publicación, la corrección se realiza de manera visible dejando registro de fecha y modificación al pie o encabezado del artículo.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Financiación y transparencia</span>
          </h2>
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-muted)]">
            {siteConfig.transparencyFundingText?.trim() ||
              'Este proyecto se sostiene mediante trabajo colaborativo independiente y aportes voluntarios de su comunidad lectora, sin condicionamiento editorial de pauta oficial ni privada.'}
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Scale className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Conflictos de interés</span>
          </h2>
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-muted)]">
            {siteConfig.editorialConflictPolicy?.trim() ||
              'Toda relación institucional, filiación política declarada o eventual conflicto de interés se informa de manera transparente en la ficha pública de cada colaborador y al pie de las investigaciones.'}
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <EditorialButton onClick={() => navigate('/apoyar')}>
          <HeartHandshake className="w-4 h-4" aria-hidden="true" />
          <span>Apoyar el medio</span>
        </EditorialButton>
        <EditorialButton variant="secondary" onClick={() => navigate('/buzon-seguro')}>
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Ir al buzón seguro</span>
        </EditorialButton>
      </div>
      </div>
    </main>
  );
};

export const LegalPage: React.FC<{ kind: 'terms' | 'privacy' }> = ({ kind }) => {
  const { siteConfig, navigate } = useSite();
  const body = kind === 'terms' ? siteConfig.termsText : siteConfig.privacyText;

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 animate-fade-up`}>
      <div className="max-w-[65ch] mx-auto space-y-6">
        <header className="border-b border-[var(--editorial-border)] pb-5 space-y-1.5">
          <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            Marco legal y editorial
          </p>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight headline-balance">
            {kind === 'terms' ? 'Términos y condiciones' : 'Política de privacidad'}
          </h1>
        </header>
        {body?.trim() ? (
          <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 text-base leading-relaxed whitespace-pre-line font-editorial text-[var(--editorial-ink)]">
            {body}
          </div>
        ) : kind === 'privacy' ? (
          <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-4 font-editorial text-base leading-relaxed text-[var(--editorial-ink)]">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Tratamiento de datos y habeas data (Colombia · Ley 1581 de 2012)
            </h2>
            <p className="text-[var(--editorial-muted)]">
              {siteConfig.siteName} respeta la privacidad de lectores y colaboradores bajo los principios de finalidad, libertad, veracidad y confidencialidad establecidos en la Ley 1581 de 2012 y el Decreto 1377 de 2013 de Colombia.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-[var(--editorial-muted)]">
              <li>Los datos de cuenta y los campos opcionales de ficha de colaborador se publican únicamente cuando su titular activa expresamente la visibilidad pública de cada dato.</li>
              <li>El acceso a registro de colaboradores está restringido exclusivamente a personas mayores de 18 años.</li>
              <li>Las pistas enviadas a través del buzón seguro no exigen registro de identidad y se custodian únicamente para evaluación editorial.</li>
            </ul>
            <div className="pt-2">
              <EditorialButton variant="secondary" size="sm" onClick={() => navigate('/contacto')}>
                Ejercer consultas o rectificación de datos
              </EditorialButton>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-4 font-editorial text-base leading-relaxed text-[var(--editorial-ink)]">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight">
              Normas de uso, autoría y derecho de réplica
            </h2>
            <p className="text-[var(--editorial-muted)]">
              El contenido publicado en {siteConfig.siteName} es de acceso abierto para lectura informativa, cita académica y difusión periodística citando debidamente la fuente y autoría correspondiente.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-[var(--editorial-muted)]">
              <li>Las opiniones y análisis firmados reflejan el criterio de sus autoras o medios aliados en ejercicio de la libertad de expresión.</li>
              <li>Toda persona o entidad aludida puede solicitar rectificación o réplica documentada mediante nuestro canal oficial de contacto.</li>
              <li>No se permiten comentarios con amenazas, suplantación, odio discriminatorio o publicación no consentida de datos sensibles.</li>
            </ul>
            <div className="pt-2">
              <EditorialButton variant="secondary" size="sm" onClick={() => navigate('/contacto')}>
                Ir a contacto y rectificaciones
              </EditorialButton>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export const ContactRectificationPage: React.FC = () => {
  const { siteConfig } = useSite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('Solicitud de rectificación o réplica');
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const challenge = useMemo(() => generateSpamChallenge(), []);
  const [challengeAnswer, setChallengeAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const contactEmail = (siteConfig.contactEmail || '').trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setSent(false);
    if (honeypot.trim()) {
      setSent(true);
      return;
    }
    const cd = checkActionCooldown('contact_form', 30000);
    if (!cd.allowed) {
      setErrMsg(`Espera ${cd.remainingSec} segundos antes de enviar otro mensaje.`);
      return;
    }
    const cleanName = name.trim().slice(0, 120);
    const cleanEmail = email.trim().slice(0, 200);
    const cleanDetails = details.trim().slice(0, 3000);
    if (cleanName.length < 2) {
      setErrMsg('Ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    if (cleanEmail.length < 5 || !cleanEmail.includes('@')) {
      setErrMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (cleanDetails.length < 5) {
      setErrMsg('Describe tu solicitud con al menos 5 caracteres.');
      return;
    }
    if (Number(challengeAnswer.trim()) !== challenge.expectedAnswer) {
      setErrMsg('Verifica la respuesta matemática de control antispam.');
      return;
    }

    setSubmitting(true);
    try {
      const id = generateId('rect');
      await setDoc(doc(db, 'reports_and_rectifications', id), {
        id,
        type: 'rectificacion',
        reporterName: cleanName,
        reporterEmail: cleanEmail,
        reason: reason.slice(0, 200),
        details: cleanDetails,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      markActionCooldown('contact_form');
      setSent(true);
      setDetails('');
      setChallengeAnswer('');
    } catch {
      setErrMsg('No se pudo enviar la solicitud en este momento. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 animate-fade-up`}>
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="border-b border-[var(--editorial-border)] pb-5 space-y-2">
          <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[var(--editorial-primary)]">
            Transparencia y derecho de réplica
          </p>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight headline-balance">
            Contacto y rectificaciones
          </h1>
          <p className="text-base text-[var(--editorial-muted)] leading-relaxed">
            {contactEmail ? (
              <>
                También puedes escribirnos directamente a{' '}
                <a
                  href={`mailto:${contactEmail}`}
                  className="underline text-[var(--editorial-primary)] font-medium"
                >
                  {contactEmail}
                </a>
                . Todas las solicitudes llegan directamente al panel de administración.
              </>
            ) : (
              'Utiliza este formulario para enviar solicitudes de rectificación, réplica o contacto editorial directamente al panel de administración.'
            )}
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-4"
        >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1.5">
              Nombre completo
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={editorialInputClass}
            />
          </div>
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              minLength={5}
              maxLength={200}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={editorialInputClass}
            />
          </div>
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1.5">Asunto</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={editorialInputClass}
          >
            <option>Solicitud de rectificación o réplica</option>
            <option>Contacto editorial / envío de fuentes</option>
            <option>Alianzas con medios independientes</option>
          </select>
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1.5">
            Mensaje detallado
          </label>
          <textarea
            required
            rows={4}
            minLength={5}
            maxLength={3000}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className={editorialInputClass}
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1.5">
            Verificación antispam: {challenge.question}
          </label>
          <input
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
        {sent && (
          <EditorialNotice tone="success">
            Tu solicitud fue recibida y registrada en la bandeja de administración.
          </EditorialNotice>
        )}

        <EditorialButton type="submit" disabled={submitting} size="lg">
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{submitting ? 'Enviando...' : 'Enviar solicitud'}</span>
        </EditorialButton>
      </form>
      </div>
    </main>
  );
};

export const CollaboratorProfilePage: React.FC<{ uid: string }> = ({ uid }) => {
  const { collaborators, adminIdentities, publishedPosts, siteConfig, navigate } = useSite();

  const isOwnerIdentity = uid === 'owner';
  const isMagazineIdentity = uid === 'magazine';
  const adminProfile = isOwnerIdentity
    ? adminIdentities.owner
    : isMagazineIdentity
    ? adminIdentities.magazine
    : null;

  const collabProfile = !adminProfile ? collaborators.find((c) => c.uid === uid) : null;

  const posts = useMemo(() => {
    if (isOwnerIdentity) {
      return publishedPosts.filter(
        (p) => p.authorProfileId === 'owner' || (!p.authorProfileId && p.authorIdentityType === 'owner')
      );
    }
    if (isMagazineIdentity) {
      return publishedPosts.filter(
        (p) => p.authorProfileId === 'magazine' || p.authorIdentityType === 'magazine'
      );
    }
    return publishedPosts.filter((p) => p.authorProfileId === uid || p.authorId === uid);
  }, [publishedPosts, uid, isOwnerIdentity, isMagazineIdentity]);

  const isVerified = Boolean(adminProfile || collabProfile?.status === 'active');
  const activeProfile = adminProfile || collabProfile;

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 space-y-10 animate-fade-up`}>
      <AuthorDossierCard
        profile={activeProfile}
        isAdminIdentity={Boolean(adminProfile)}
        fallbackName={posts[0]?.authorName || 'Perfil editorial'}
        verified={isVerified}
        variant="full"
        postCount={posts.length}
      />

      {siteConfig.authorLiabilityNotice?.trim() && (
        <EditorialNotice tone="info">{siteConfig.authorLiabilityNotice}</EditorialNotice>
      )}

      {posts.length === 0 ? (
        <EmptyState
          title="Sin publicaciones visibles todavía"
          description="Este perfil editorial aún no registra notas publicadas en la edición actual."
          action={
            <EditorialButton variant="secondary" onClick={() => navigate('/colaboradores')}>
              Volver al directorio
            </EditorialButton>
          }
        />
      ) : (
        <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {posts.map((p) => (
            <EditorialStaggerItem key={p.id}>
              <ArticleCard post={p} />
            </EditorialStaggerItem>
          ))}
        </EditorialStaggerGroup>
      )}
    </main>
  );
};

export const BookmarksPage: React.FC = () => {
  const { bookmarks, firebaseUser } = useAuth();
  const { publishedPosts, siteConfig, navigate, setAuthModalOpen } = useSite();
  const [historyItems, setHistoryItems] = useState<ReadingHistoryItem[]>(() => getReadingHistory());
  const [highlights, setHighlights] = useState<ReaderHighlight[]>(() => getReaderHighlights());
  const [copiedHighlightId, setCopiedHighlightId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'saved' | 'history' | 'highlights'>(() =>
    firebaseUser
      ? 'saved'
      : getReaderHighlights().length > 0
      ? 'highlights'
      : getReadingHistory().length > 0
      ? 'history'
      : 'saved'
  );

  useEffect(() => {
    const unsubHistory = subscribeReadingHistory(() => {
      setHistoryItems(getReadingHistory());
    });
    const unsubHighlights = subscribeReaderHighlights(() => {
      setHighlights(getReaderHighlights());
    });
    return () => {
      unsubHistory();
      unsubHighlights();
    };
  }, []);

  const handleCopyHighlight = async (h: ReaderHighlight) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const formatted = `«${h.quote}» — ${h.authorName}, ${siteConfig.siteName} (${origin}/articulo/${h.slug})`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedHighlightId(h.id);
      window.setTimeout(() => setCopiedHighlightId(null), 1800);
    } catch {
      // Ignorar si no hay permiso
    }
  };

  const savedPosts = bookmarks
    .map((b) => publishedPosts.find((p) => p.id === b.postId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12 space-y-7 animate-fade-up`}>
      <SectionHeader
        kicker="Biblioteca personal"
        title="Guardados, historial y citas"
        subtitle="Retoma reportajes pendientes, consulta tus pasajes subrayados o revisa tus lecturas sincronizadas."
        action={
          <div className="inline-flex flex-wrap items-center rounded-sm border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xs font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'saved'
                  ? 'bg-[var(--editorial-primary)] text-white'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Guardados ({firebaseUser ? bookmarks.length : 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('highlights')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xs font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'highlights'
                  ? 'bg-[var(--editorial-primary)] text-white'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              <Quote className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Citas ({highlights.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xs font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'history'
                  ? 'bg-[var(--editorial-primary)] text-white'
                  : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
              }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Historial ({historyItems.length})</span>
            </button>
          </div>
        }
      />

      {activeTab === 'saved' ? (
        !firebaseUser ? (
          <div className="max-w-xl mx-auto pt-4">
            <EmptyState
              icon={<Bookmark className="w-6 h-6" aria-hidden="true" />}
              kicker="Sincronización entre dispositivos"
              title="Inicia sesión para ver tus guardados"
              description="Tus artículos marcados con Guardar se sincronizan con tu cuenta. Mientras tanto, tus citas e historial local ya están disponibles en las otras pestañas."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <EditorialButton size="lg" onClick={() => setAuthModalOpen(true)}>
                    Iniciar sesión
                  </EditorialButton>
                  {historyItems.length > 0 && (
                    <EditorialButton variant="secondary" size="lg" onClick={() => setActiveTab('history')}>
                      Ver historial local ({historyItems.length})
                    </EditorialButton>
                  )}
                </div>
              }
            />
          </div>
        ) : savedPosts.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-6 h-6" aria-hidden="true" />}
            title="Aún no guardas artículos"
            description="Cuando marques una publicación con el botón Guardar, aparecerá aquí organizada."
            action={<EditorialButton onClick={() => navigate('/')}>Explorar portada</EditorialButton>}
          />
        ) : (
          <EditorialStaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {savedPosts.map((p) => (
              <EditorialStaggerItem key={p.id}>
                <ArticleCard post={p} />
              </EditorialStaggerItem>
            ))}
          </EditorialStaggerGroup>
        )
      ) : activeTab === 'highlights' ? (
        highlights.length === 0 ? (
          <EmptyState
            icon={<Quote className="w-6 h-6" aria-hidden="true" />}
            kicker="Cuaderno de citas"
            title="Aún no has subrayado ningún fragmento"
            description="Selecciona cualquier frase dentro de un artículo y pulsa «Guardar cita» en la barra flotante para archivarlo aquí con su fuente."
            action={<EditorialButton onClick={() => navigate('/')}>Explorar artículos</EditorialButton>}
          />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[var(--editorial-border)]">
              <p className="text-xs font-display uppercase tracking-wider text-[var(--editorial-muted)]">
                Cuaderno local en este dispositivo · {highlights.length}{' '}
                {highlights.length === 1 ? 'cita guardada' : 'citas guardadas'}
              </p>
              <button
                type="button"
                onClick={() => clearReaderHighlights()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-red-600 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-red-700 dark:hover:text-red-400 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpiar citas</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {highlights.map((h) => (
                <article
                  key={h.id}
                  className="rounded-md editorial-double-rule-crimson border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--editorial-primary)] truncate">
                        {h.categoryName ? `${h.categoryName} · ${h.authorName}` : h.authorName}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeReaderHighlight(h.id)}
                        aria-label="Eliminar cita guardada"
                        className="w-7 h-7 flex items-center justify-center rounded-sm text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <blockquote className="font-editorial text-base sm:text-lg italic leading-relaxed text-[var(--editorial-ink)]">
                      «{h.quote}»
                    </blockquote>
                  </div>

                  <div className="pt-3 border-t border-[var(--editorial-border)] flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={`/articulo/${h.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/articulo/${h.slug}`);
                      }}
                      className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] hover:underline truncate max-w-[65%]"
                    >
                      {h.postTitle}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyHighlight(h)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] text-[11px] font-display font-bold uppercase tracking-wider text-[var(--editorial-ink)] cursor-pointer transition-colors"
                    >
                      {copiedHighlightId === h.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedHighlightId === h.id ? 'Copiada' : 'Copiar'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )
      ) : historyItems.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" aria-hidden="true" />}
          kicker="Memoria local de lectura"
          title="Tu historial está vacío"
          description="A medida que leas crónicas, investigaciones y columnas, registraremos tu avance automáticamente aquí."
          action={<EditorialButton onClick={() => navigate('/')}>Ir a portada</EditorialButton>}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[var(--editorial-border)]">
            <p className="text-xs font-display uppercase tracking-wider text-[var(--editorial-muted)]">
              Guardado únicamente en este navegador · {historyItems.length}{' '}
              {historyItems.length === 1 ? 'entrega' : 'entregas'}
            </p>
            <button
              type="button"
              onClick={() => clearReadingHistory()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[var(--editorial-border)] hover:border-red-600 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-red-700 dark:hover:text-red-400 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar historial</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {historyItems.map((item) => (
              <article
                key={item.postId}
                className="group rounded-md border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--editorial-primary)]/60 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--editorial-primary)] truncate">
                      {item.categoryName}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeReadingHistoryItem(item.postId)}
                      aria-label={`Quitar ${item.title} del historial`}
                      className="w-7 h-7 flex items-center justify-center rounded-sm text-[var(--editorial-muted)] hover:text-red-600 cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="font-display text-xl font-bold leading-snug headline-balance text-[var(--editorial-ink)]">
                    <a
                      href={`/articulo/${item.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/articulo/${item.slug}`);
                      }}
                      className="editorial-ink-underline group-hover:text-[var(--editorial-primary)] transition-colors"
                    >
                      {item.title}
                    </a>
                  </h3>

                  <p className="text-xs text-[var(--editorial-muted)]">
                    {item.authorName} · <span className="font-tabular">{item.readTimeMinutes} min</span>
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--editorial-border)]">
                  <div className="flex items-center justify-between text-[11px] font-display font-bold uppercase tracking-wider">
                    <span className={item.progress >= 95 ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--editorial-muted)]'}>
                      {item.progress >= 95 ? 'Lectura completada' : `${item.progress}% leído`}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/articulo/${item.slug}`)}
                      className="inline-flex items-center gap-1 text-[var(--editorial-primary)] hover:underline cursor-pointer"
                    >
                      <span>{item.progress >= 95 ? 'Releer' : 'Continuar'}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="h-[3px] w-full bg-[var(--editorial-border)] overflow-hidden">
                    <div
                      className={`h-full transition-all ${item.progress >= 95 ? 'bg-emerald-600' : 'bg-[var(--editorial-primary)]'}`}
                      style={{ width: `${Math.max(4, item.progress)}%` }}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </main>
  );
};

export const FeedXmlPage: React.FC<{ kind: 'rss' | 'sitemap' }> = ({ kind }) => {
  const { publishedPosts, siteConfig } = useSite();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const xml =
    kind === 'rss'
      ? generateRssXml(publishedPosts, siteConfig, origin)
      : generateSitemapXml(publishedPosts, origin);
  const filename = kind === 'rss' ? 'rss.xml' : 'sitemap.xml';
  const mime = kind === 'rss' ? 'application/rss+xml;charset=utf-8' : 'application/xml;charset=utf-8';

  return (
    <main className={`${EDITORIAL_CONTAINER_CLASS} py-10 sm:py-12`}>
      <div className="max-w-4xl mx-auto space-y-5">
        <SectionHeader
          kicker="Sindicación y rastreo"
          title={kind === 'rss' ? 'Feed RSS 2.0' : 'Mapa del sitio XML'}
          action={
            <EditorialButton onClick={() => downloadTextFile(filename, xml, mime)}>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Descargar {filename}</span>
            </EditorialButton>
          }
        />
        <pre className="p-5 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-x-auto text-xs font-tabular leading-relaxed">
          {xml}
        </pre>
      </div>
    </main>
  );
};
