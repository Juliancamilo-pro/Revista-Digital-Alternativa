import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowUpRight, Bell, BellOff, FileCode2, Mail, Rss } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { checkActionCooldown, markActionCooldown } from '../lib/appCheck';
import { db } from '../lib/firebase';
import {
  disableArticleAlerts,
  getArticleAlertsEnabled,
  isArticleAlertsSupported,
  requestArticleAlertsPermission,
} from '../lib/notifications';
import { downloadTextFile, generateId, generateRssXml, generateSitemapXml, sanitizeExternalUrl } from '../lib/utils';
import { ThemeFooterBorder } from './themes/ThemeFooterBorder';
import { EDITORIAL_CONTAINER_CLASS } from './ui/EditorialPrimitives';

const NEWSLETTER_TOPICS = [
  'Investigación',
  'Tolima y territorio',
  'Cultura y Pódcast',
  'Análisis laboral y social',
] as const;

export const Footer: React.FC = () => {
  const { siteConfig, categories, publishedPosts, readingMode, navigate } = useSite();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(['Investigación', 'Tolima y territorio']);
  const [websiteTrap, setWebsiteTrap] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => getArticleAlertsEnabled());
  const [alertsMessage, setAlertsMessage] = useState<string | null>(null);

  if (readingMode) return null;

  const twitterUrl = sanitizeExternalUrl(siteConfig.socialLinks?.twitter || '');
  const instagramUrl = sanitizeExternalUrl(siteConfig.socialLinks?.instagram || '');
  const youtubeUrl = sanitizeExternalUrl(siteConfig.socialLinks?.youtube || '');
  const telegramUrl = sanitizeExternalUrl(siteConfig.socialLinks?.telegram || '');
  const facebookUrl = sanitizeExternalUrl(siteConfig.socialLinks?.facebook || '');
  const hasSocialLinks = Boolean(twitterUrl || instagramUrl || youtubeUrl || telegramUrl || facebookUrl);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (websiteTrap.trim()) {
      setFeedback({ ok: true, text: 'Suscripción registrada.' });
      return;
    }
    const cd = checkActionCooldown('newsletter', 30000);
    if (!cd.allowed) {
      setFeedback({ ok: false, text: `Espera ${cd.remainingSec}s antes de enviar otra suscripción.` });
      return;
    }
    const cleanEmail = email.trim().toLowerCase().slice(0, 200);
    if (cleanEmail.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFeedback({ ok: false, text: 'Ingresa un correo electrónico válido.' });
      return;
    }
    setSubmitting(true);
    try {
      const id = generateId('sub');
      const cleanTopics = selectedTopics.slice(0, 15);
      await setDoc(doc(db, 'newsletter_subscribers', id), {
        id,
        email: cleanEmail,
        name: name.trim().slice(0, 120),
        ...(cleanTopics.length > 0 ? { topics: cleanTopics } : {}),
        createdAt: serverTimestamp(),
      });
      markActionCooldown('newsletter');
      setEmail('');
      setName('');
      setFeedback({ ok: true, text: 'Suscripción confirmada al boletín editorial.' });
    } catch {
      setFeedback({ ok: false, text: 'No se pudo completar la suscripción en este momento.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadRss = () => {
    const xml = generateRssXml(publishedPosts, siteConfig, window.location.origin);
    downloadTextFile('rss.xml', xml, 'application/rss+xml;charset=utf-8');
  };

  const handleDownloadSitemap = () => {
    const xml = generateSitemapXml(publishedPosts, window.location.origin);
    downloadTextFile('sitemap.xml', xml, 'application/xml;charset=utf-8');
  };

  const footerAboutBlurb =
    siteConfig.uiTexts?.footerAboutBlurb || siteConfig.tagline;
  const footerOriginLine =
    siteConfig.uiTexts?.footerOriginLine || 'Hecho en el Tolima, para Colombia';
  const footerSectionsTitle =
    siteConfig.uiTexts?.footerSectionsTitle || 'Secciones';
  const footerTransparencyTitle =
    siteConfig.uiTexts?.footerTransparencyTitle || 'Transparencia y Red';
  const footerNewsletterTitle =
    siteConfig.uiTexts?.footerNewsletterTitle || 'Boletín semanal';
  const footerNewsletterSubtitle =
    siteConfig.uiTexts?.footerNewsletterSubtitle ||
    'Recibe investigaciones, columnas y especiales sin algoritmos intermediarios.';
  const footerNewsletterCta =
    siteConfig.uiTexts?.footerNewsletterCta || 'Suscribirme al boletín';
  const footerCopyrightNote =
    siteConfig.uiTexts?.footerCopyrightNote ||
    'Hecho en el Tolima, para Colombia. Periodismo independiente sin filtros corporativos.';

  return (
    <footer className="mt-20 border-t-4 border-[var(--editorial-primary)] bg-[#111111] text-[#F4F1EA] shadow-2xl relative">
      <ThemeFooterBorder />
      <div className={`${EDITORIAL_CONTAINER_CLASS} py-12 lg:py-16`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-neutral-800">
          {/* Marca y manifiesto */}
          <div className="lg:col-span-4 space-y-4 text-center md:text-left">
            <div className="space-y-2">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                {footerOriginLine}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white headline-balance">
                {siteConfig.siteName}
              </h2>
            </div>
            <p className="text-sm text-neutral-300 leading-relaxed font-editorial max-w-[38ch] mx-auto md:mx-0">
              {footerAboutBlurb}
            </p>
            {hasSocialLinks && (
              <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-1 text-xs font-display font-bold uppercase tracking-wider text-neutral-300">
                {twitterUrl && (
                  <a
                    href={twitterUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-[var(--editorial-primary)] hover:text-white transition-colors"
                  >
                    X <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-[var(--editorial-primary)] hover:text-white transition-colors"
                  >
                    Instagram <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {youtubeUrl && (
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-[var(--editorial-primary)] hover:text-white transition-colors"
                  >
                    YouTube <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-[var(--editorial-primary)] hover:text-white transition-colors"
                  >
                    Telegram <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {facebookUrl && (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-[var(--editorial-primary)] hover:text-white transition-colors"
                  >
                    Facebook <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Secciones */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)] mb-4">
              {footerSectionsTitle}
            </h3>
            <ul className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-2.5 text-sm text-neutral-300">
              {categories.slice(0, 10).map((cat) => (
                <li key={cat.id}>
                  <a
                    href={`/categoria/${cat.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/categoria/${cat.slug}`);
                    }}
                    className="hover:text-white transition-colors inline-block py-0.5"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Institucional y transparencia */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)] mb-4">
              {footerTransparencyTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li>
                <a href="/tolima" onClick={(e) => { e.preventDefault(); navigate('/tolima'); }} className="hover:text-white font-semibold text-amber-200 transition-colors">
                  Tolima, Capital Musical
                </a>
              </li>
              <li>
                <a href="/quienes-somos" onClick={(e) => { e.preventDefault(); navigate('/quienes-somos'); }} className="hover:text-white transition-colors">
                  Quiénes somos
                </a>
              </li>
              <li>
                <a href="/como-trabajamos" onClick={(e) => { e.preventDefault(); navigate('/como-trabajamos'); }} className="hover:text-white transition-colors">
                  Cómo trabajamos
                </a>
              </li>
              <li>
                <a href="/colaboradores" onClick={(e) => { e.preventDefault(); navigate('/colaboradores'); }} className="hover:text-white font-semibold text-white transition-colors">
                  Conozcan a nuestros colaboradores
                </a>
              </li>
              <li>
                <a href="/unete" onClick={(e) => { e.preventDefault(); navigate('/unete'); }} className="hover:text-white transition-colors">
                  Únete como colaborador
                </a>
              </li>
              <li>
                <a href="/apoyar" onClick={(e) => { e.preventDefault(); navigate('/apoyar'); }} className="hover:text-white font-semibold text-amber-200 transition-colors">
                  Apoyar el medio
                </a>
              </li>
              <li>
                <a href="/buzon-seguro" onClick={(e) => { e.preventDefault(); navigate('/buzon-seguro'); }} className="hover:text-white transition-colors">
                  Buzón seguro de pistas
                </a>
              </li>
              <li>
                <a href="/contacto" onClick={(e) => { e.preventDefault(); navigate('/contacto'); }} className="hover:text-white transition-colors">
                  Contacto y rectificaciones
                </a>
              </li>
              <li className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-neutral-400">
                <a href="/terminos" onClick={(e) => { e.preventDefault(); navigate('/terminos'); }} className="hover:text-white transition-colors">
                  Términos
                </a>
                <a href="/privacidad" onClick={(e) => { e.preventDefault(); navigate('/privacidad'); }} className="hover:text-white transition-colors">
                  Privacidad
                </a>
              </li>
            </ul>
            <div className="flex items-center gap-2 mt-5 pt-4 border-t border-neutral-800 text-xs font-display uppercase tracking-wider text-neutral-400">
              <button
                type="button"
                onClick={handleDownloadRss}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800 hover:text-white hover:border-neutral-600 cursor-pointer transition-colors"
              >
                <Rss className="w-3.5 h-3.5" aria-hidden="true" />
                <span>RSS</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSitemap}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-full bg-neutral-900 border border-neutral-800 hover:text-white hover:border-neutral-600 cursor-pointer transition-colors"
              >
                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sitemap</span>
              </button>
            </div>
          </div>

          {/* Boletín semanal */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)] mb-4">
              {footerNewsletterTitle}
            </h3>
            <p className="text-sm text-neutral-300 mb-3.5 leading-relaxed">
              {footerNewsletterSubtitle}
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={websiteTrap}
                onChange={(e) => setWebsiteTrap(e.target.value)}
                className="hidden"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu nombre (opcional)"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-700 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--editorial-primary)] transition-colors"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.org"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-700 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[var(--editorial-primary)] transition-colors"
              />
              <fieldset className="space-y-2 pt-1">
                <legend className="text-[11px] font-display uppercase tracking-wider text-neutral-400">
                  Temas de interés
                </legend>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-300">
                  {NEWSLETTER_TOPICS.map((topic) => {
                    const checked = selectedTopics.includes(topic);
                    return (
                      <label key={topic} className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[28px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedTopics((prev) =>
                              prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
                            )
                          }
                          className="w-4 h-4 accent-[var(--editorial-primary)]"
                        />
                        <span className="truncate">{topic}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{submitting ? 'Suscribiendo...' : footerNewsletterCta}</span>
              </button>
            </form>
            {feedback && (
              <p role="status" className={`mt-2.5 text-xs ${feedback.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                {feedback.text}
              </p>
            )}

            {isArticleAlertsSupported() && (
              <div className="mt-4 pt-4 border-t border-neutral-800 space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    setAlertsMessage(null);
                    if (alertsEnabled) {
                      disableArticleAlerts();
                      setAlertsEnabled(false);
                      setAlertsMessage('Alertas de nuevas publicaciones desactivadas.');
                    } else {
                      const res = await requestArticleAlertsPermission();
                      setAlertsEnabled(res.ok);
                      setAlertsMessage(res.message);
                    }
                  }}
                  className={`w-full min-h-[42px] py-2 px-3 rounded-xl border text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    alertsEnabled
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      : 'border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-neutral-500'
                  }`}
                >
                  {alertsEnabled ? (
                    <>
                      <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Alertas PWA activas</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Alertas de nuevas notas (PWA)</span>
                    </>
                  )}
                </button>
                {alertsMessage && (
                  <p className="text-[11px] text-neutral-300 leading-snug">{alertsMessage}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Responsabilidad editorial y copyright */}
        <div className="pt-8 space-y-3 text-xs text-neutral-400 leading-relaxed">
          {siteConfig.authorLiabilityNotice && (
            <p className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 text-neutral-300">
              {siteConfig.authorLiabilityNotice}
            </p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-center sm:text-left">
            <span>
              © {new Date().getFullYear()} {siteConfig.siteName}. {footerCopyrightNote}
            </span>
            {siteConfig.contactEmail?.trim() && (
              <span>Contacto editorial: {siteConfig.contactEmail.trim()}</span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
