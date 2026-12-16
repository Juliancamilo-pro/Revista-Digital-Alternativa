import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, HeartHandshake, Scale, ShieldCheck, Wallet } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { sanitizeExternalUrl } from '../lib/utils';
import { TricolorHairline } from './TolimaAccents';
import { EditorialButton, EditorialNotice } from './ui/EditorialPrimitives';

const PROVIDER_LABELS: Record<string, string> = {
  wompi: 'Wompi Colombia',
  payu: 'PayU Latam',
  mercadopago: 'Mercado Pago',
  custom: 'Aporte directo',
};

export const SupportPage: React.FC = () => {
  const { siteConfig, navigate } = useSite();

  const amounts = useMemo(() => {
    const raw = siteConfig.donationAmounts;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.filter((n) => typeof n === 'number' && n > 0).slice(0, 6);
    }
    return [15000, 30000, 60000, 120000];
  }, [siteConfig.donationAmounts]);

  const [selectedAmount, setSelectedAmount] = useState<number>(amounts[1] || amounts[0] || 30000);

  const singleUrl = sanitizeExternalUrl(siteConfig.donationUrl || '');
  const monthlyUrl = sanitizeExternalUrl(siteConfig.donationMonthlyUrl || '');
  const isActive = Boolean(siteConfig.donationsEnabled && (singleUrl || monthlyUrl));
  const providerLabel = PROVIDER_LABELS[siteConfig.donationProvider || 'wompi'] || 'Pasarela verificada';

  const formatCop = (val: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8 animate-fade-up">
      <section className="tolima-weave-bg editorial-broadsheet-grain rounded-3xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] overflow-hidden shadow-sm">
        <TricolorHairline />
        <div className="p-6 sm:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>Sostenibilidad lectora</span>
            <span aria-hidden="true" className="text-[var(--editorial-muted)]">·</span>
            <span>Periodismo independiente</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[1.02] headline-balance text-[var(--editorial-ink)]">
            Apoya el periodismo sin pauta condicionada
          </h1>

          <p className="font-editorial text-base sm:text-xl text-[var(--editorial-muted)] leading-relaxed max-w-3xl">
            {siteConfig.donationDescription?.trim() ||
              `${siteConfig.siteName} investiga y publica desde el Tolima para toda Colombia sin depender de pauta gubernamental condicionada ni conglomerados económicos. Tu aporte sostiene reportería territorial, verificación de datos y servidor abierto.`}
          </p>
        </div>
      </section>

      {isActive ? (
        <section className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-4">
            <div className="space-y-0.5">
              <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                Contribuciones en pesos colombianos (COP)
              </p>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
                Elige tu modalidad de respaldo
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>{providerLabel}</span>
            </span>
          </div>

          <div className="space-y-2.5">
            <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
              Monto de referencia sugerido
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {amounts.map((amount) => {
                const selected = selectedAmount === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setSelectedAmount(amount)}
                    className={`rounded-xl border px-4 py-3 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)] text-white shadow-md -translate-y-0.5'
                        : 'border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:border-[var(--editorial-primary)]/60 hover:-translate-y-px text-[var(--editorial-ink)]'
                    }`}
                  >
                    <span className="block font-display text-lg font-extrabold font-tabular">
                      {formatCop(amount)}
                    </span>
                    <span
                      className={`text-[11px] font-display uppercase tracking-wider ${
                        selected ? 'text-white/85' : 'text-[var(--editorial-muted)]'
                      }`}
                    >
                      Aporte editorial
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-bold uppercase text-[var(--editorial-ink)]">
                Aporte seleccionado: <span className="font-tabular text-[var(--editorial-primary)]">{formatCop(selectedAmount)} COP</span>
              </p>
              <p className="text-xs text-[var(--editorial-muted)]">
                Serás dirigido al canal oficial configurado por la administración del medio. Ningún aporte otorga injerencia sobre la línea informativa.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {singleUrl && (
                <a
                  href={singleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] text-white font-display text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Aporte único</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
              {monthlyUrl && (
                <a
                  href={monthlyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[var(--editorial-border)] bg-[var(--editorial-ink)] text-[var(--editorial-paper)] font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
                >
                  <span>Suscripción mensual</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </section>
      ) : (
        <EditorialNotice tone="info">
          <p className="font-display font-extrabold uppercase tracking-wider">
            Campaña de aportes económicos en preparación
          </p>
          <p className="mt-1">
            La dirección del medio aún no ha habilitado un enlace de pasarela en esta edición. Mientras tanto, puedes respaldar la revista compartiendo nuestras investigaciones, enviando pistas al buzón seguro o sumándote a la red de colaboradores.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <EditorialButton size="sm" onClick={() => navigate('/como-trabajamos')}>
              <span>Cómo trabajamos</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </EditorialButton>
            <EditorialButton size="sm" variant="secondary" onClick={() => navigate('/unete')}>
              <span>Unirme como colaborador</span>
            </EditorialButton>
          </div>
        </EditorialNotice>
      )}

      {/* Transparencia financiera y conflictos de interés */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Transparencia financiera</span>
          </h2>
          <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed whitespace-pre-line">
            {siteConfig.transparencyFundingText?.trim() ||
              'Publicamos de manera abierta nuestros principios de sostenibilidad: el dinero recibido por aportes lectores se destina exclusivamente a reportería en territorio, honorarios periodísticos, verificación documental e infraestructura tecnológica.'}
          </p>
        </article>

        <article className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-3">
          <h2 className="font-display text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
            <Scale className="w-4 h-4 text-[var(--editorial-primary)]" aria-hidden="true" />
            <span>Conflictos de interés</span>
          </h2>
          <p className="font-editorial text-sm sm:text-base text-[var(--editorial-muted)] leading-relaxed whitespace-pre-line">
            {siteConfig.editorialConflictPolicy?.trim() ||
              'Los donantes y patrocinadores nunca revisan borradores, definen titulares ni vetan investigaciones sobre actores públicos o privados. Cualquier vínculo potencial se declara explícitamente al pie de cada nota.'}
          </p>
        </article>
      </div>
    </main>
  );
};
