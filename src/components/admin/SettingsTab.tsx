import React, { useState } from 'react';
import { ShieldCheck, Upload } from 'lucide-react';
import { isAppCheckConfigured } from '../../lib/appCheck';
import { resolveBrandLogoUrl, uploadMediaAsset } from '../../lib/utils';
import { SiteConfig } from '../../types/editorial';
import { EditorialButton, editorialInputClass } from '../ui/EditorialPrimitives';

interface SettingsTabProps {
  cfgDraft: SiteConfig;
  setCfgDraft: React.Dispatch<React.SetStateAction<SiteConfig>>;
  onSaveConfig: (next: SiteConfig, msg: string, logAction?: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  cfgDraft,
  setCfgDraft,
  onSaveConfig,
  onNotify,
}) => {
  const [logoUploadProgress, setLogoUploadProgress] = useState<number | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveConfig(
          cfgDraft,
          'Identidad y textos del sitio guardados.',
          'Configuración general del sitio actualizada'
        );
      }}
      className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--editorial-border)] pb-4">
        <h2 className="font-display text-2xl font-extrabold uppercase">Configuración general del medio</h2>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-display font-bold uppercase bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border)]">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${isAppCheckConfigured() ? 'text-emerald-600' : 'text-amber-600'}`}
            aria-hidden="true"
          />
          <span>
            {isAppCheckConfigured() ? 'App Check activo + Antispam' : 'Antispam activo (App Check opcional)'}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Nombre de la revista</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={cfgDraft.siteName}
            onChange={(e) => setCfgDraft({ ...cfgDraft, siteName: e.target.value })}
            className={editorialInputClass}
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">
            Correo de contacto editorial (opcional)
          </label>
          <input
            type="email"
            value={cfgDraft.contactEmail}
            onChange={(e) => setCfgDraft({ ...cfgDraft, contactEmail: e.target.value })}
            placeholder="Deja vacío si aún no tienes correo"
            className={editorialInputClass}
          />
        </div>
      </div>

      <div>
        <label className="block font-display text-xs font-bold uppercase mb-1">Lema editorial</label>
        <input
          type="text"
          value={cfgDraft.tagline}
          onChange={(e) => setCfgDraft({ ...cfgDraft, tagline: e.target.value })}
          className={editorialInputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
        <div className="sm:col-span-1 space-y-2">
          <label className="block font-display text-xs font-bold uppercase">Logo (URL o subir)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={cfgDraft.logoUrl}
              onChange={(e) => setCfgDraft({ ...cfgDraft, logoUrl: e.target.value })}
              className={`${editorialInputClass} text-xs`}
            />
            <label className="px-3.5 py-2 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] text-xs font-display font-bold uppercase cursor-pointer flex items-center gap-1 shrink-0">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setLogoUploadProgress(5);
                    try {
                      const res = await uploadMediaAsset(
                        f,
                        'site',
                        (pct) => setLogoUploadProgress(pct),
                        'logo'
                      );
                      setCfgDraft({ ...cfgDraft, logoUrl: res.url });
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'No se pudo subir el logo.');
                    } finally {
                      setTimeout(() => setLogoUploadProgress(null), 600);
                    }
                  }
                }}
              />
            </label>
          </div>
          {logoUploadProgress !== null && (
            <div className="h-1.5 rounded-full bg-[var(--editorial-surface-subtle)] overflow-hidden">
              <div className="h-1.5 bg-[var(--editorial-primary)]" style={{ width: `${logoUploadProgress}%` }} />
            </div>
          )}
          <div className="flex items-center gap-2.5 pt-1">
            <img
              src={resolveBrandLogoUrl(cfgDraft.logoUrl)}
              alt="Vista previa del logo"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-sm object-cover border border-[var(--editorial-border)] bg-white shrink-0"
            />
            <span className="text-[11px] text-[var(--editorial-muted)]">
              {cfgDraft.logoUrl?.trim()
                ? 'Logo personalizado activo. Se sincroniza como favicon e ícono PWA.'
                : 'Logo oficial activo. Déjalo vacío para mantener el logo oficial o sube uno nuevo.'}
            </span>
          </div>
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Color primario</label>
          <input
            type="color"
            value={cfgDraft.primaryColor}
            onChange={(e) => setCfgDraft({ ...cfgDraft, primaryColor: e.target.value })}
            className="w-full h-10 p-1 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] cursor-pointer"
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Color de acento</label>
          <input
            type="color"
            value={cfgDraft.accentColor}
            onChange={(e) => setCfgDraft({ ...cfgDraft, accentColor: e.target.value })}
            className="w-full h-10 p-1 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] cursor-pointer"
          />
        </div>
      </div>

      {/* Redes sociales oficiales */}
      <div className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 space-y-3">
        <div>
          <h3 className="font-display text-sm font-bold uppercase">Redes sociales oficiales (opcionales)</h3>
          <p className="text-xs text-[var(--editorial-muted)]">
            Cada enlace aparecerá en el pie de página únicamente cuando pegues su URL completa.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(
            [
              ['instagram', 'Instagram (https://...)'],
              ['twitter', 'X / Twitter (https://...)'],
              ['facebook', 'Facebook (https://...)'],
              ['youtube', 'YouTube (https://...)'],
              ['telegram', 'Telegram (https://...)'],
            ] as const
          ).map(([key, ph]) => (
            <input
              key={key}
              type="url"
              value={cfgDraft.socialLinks?.[key] || ''}
              onChange={(e) =>
                setCfgDraft({
                  ...cfgDraft,
                  socialLinks: { ...cfgDraft.socialLinks, [key]: e.target.value },
                })
              }
              placeholder={ph}
              className={`${editorialInputClass} text-xs`}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block font-display text-xs font-bold uppercase mb-1">
          Texto institucional: Quiénes somos
        </label>
        <textarea
          rows={4}
          value={cfgDraft.aboutText}
          onChange={(e) => setCfgDraft({ ...cfgDraft, aboutText: e.target.value })}
          placeholder="Describe la misión editorial de la revista..."
          className={editorialInputClass}
        />
      </div>

      {/* Transparencia editorial */}
      <div className="space-y-3 pt-2 border-t border-[var(--editorial-border)]">
        <h3 className="font-display text-sm font-bold uppercase">
          Página “Cómo trabajamos” (Transparencia editorial)
        </h3>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">
            Metodología y cómo trabajamos
          </label>
          <textarea
            rows={3}
            value={cfgDraft.howWeWorkText}
            onChange={(e) => setCfgDraft({ ...cfgDraft, howWeWorkText: e.target.value })}
            className={editorialInputClass}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1">
              Política de fuentes y verificación
            </label>
            <textarea
              rows={3}
              value={cfgDraft.sourcesPolicyText}
              onChange={(e) => setCfgDraft({ ...cfgDraft, sourcesPolicyText: e.target.value })}
              className={editorialInputClass}
            />
          </div>
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1">
              Política de fe de erratas y correcciones
            </label>
            <textarea
              rows={3}
              value={cfgDraft.correctionsPolicyText}
              onChange={(e) => setCfgDraft({ ...cfgDraft, correctionsPolicyText: e.target.value })}
              className={editorialInputClass}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1">
              Transparencia financiera y financiación
            </label>
            <textarea
              rows={3}
              value={cfgDraft.transparencyFundingText || ''}
              onChange={(e) => setCfgDraft({ ...cfgDraft, transparencyFundingText: e.target.value })}
              className={editorialInputClass}
            />
          </div>
          <div>
            <label className="block font-display text-xs font-bold uppercase mb-1">
              Política de conflictos de interés
            </label>
            <textarea
              rows={3}
              value={cfgDraft.editorialConflictPolicy || ''}
              onChange={(e) => setCfgDraft({ ...cfgDraft, editorialConflictPolicy: e.target.value })}
              className={editorialInputClass}
            />
          </div>
        </div>
      </div>

      {/* Redacción, chat e inactividad */}
      <div className="space-y-4 pt-2 border-t border-[var(--editorial-border)]">
        <h3 className="font-display text-sm font-bold uppercase">
          Redacción interna y ciclo de actividad (Ley 1581 de 2012)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <label className="flex items-start gap-2.5 text-xs font-display font-bold uppercase cursor-pointer">
            <input
              type="checkbox"
              checked={cfgDraft.generalChatEnabled !== false}
              onChange={(e) => setCfgDraft({ ...cfgDraft, generalChatEnabled: e.target.checked })}
              className="mt-0.5"
            />
            <span>Habilitar sala de chat general de redacción</span>
          </label>
          <label className="flex items-start gap-2.5 text-xs font-display font-bold uppercase cursor-pointer">
            <input
              type="checkbox"
              checked={cfgDraft.inactivityAutoEnabled !== false}
              onChange={(e) => setCfgDraft({ ...cfgDraft, inactivityAutoEnabled: e.target.checked })}
              className="mt-0.5"
            />
            <span>Depuración automática por inactividad</span>
          </label>
          <div>
            <label className="block font-display text-[11px] font-bold uppercase mb-1">
              Días de inactividad (30 a 90)
            </label>
            <input
              type="number"
              min={30}
              max={90}
              value={cfgDraft.inactivityDeletionDays ?? 60}
              onChange={(e) =>
                setCfgDraft({
                  ...cfgDraft,
                  inactivityDeletionDays: Math.max(30, Math.min(90, Number(e.target.value) || 60)),
                })
              }
              className={editorialInputClass}
            />
          </div>
        </div>
      </div>

      {/* Sostenibilidad / Donaciones */}
      <div className="space-y-3 pt-2 border-t border-[var(--editorial-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold uppercase">
            Sostenibilidad y apoyo lector (/apoyar)
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cfgDraft.donationsEnabled)}
              onChange={(e) => setCfgDraft({ ...cfgDraft, donationsEnabled: e.target.checked })}
            />
            <span>Activar módulo de apoyo económico</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-display text-[11px] font-bold uppercase mb-1">Pasarela</label>
            <select
              value={cfgDraft.donationProvider || 'wompi'}
              onChange={(e) =>
                setCfgDraft({
                  ...cfgDraft,
                  donationProvider: e.target.value as SiteConfig['donationProvider'],
                })
              }
              className={editorialInputClass}
            >
              <option value="wompi">Wompi (Colombia)</option>
              <option value="payu">PayU Latam</option>
              <option value="mercadopago">Mercado Pago</option>
              <option value="custom">Enlace directo / Vaki / Patreon</option>
            </select>
          </div>
          <div>
            <label className="block font-display text-[11px] font-bold uppercase mb-1">URL aporte único</label>
            <input
              type="url"
              value={cfgDraft.donationUrl || ''}
              onChange={(e) => setCfgDraft({ ...cfgDraft, donationUrl: e.target.value })}
              placeholder="https://checkout.wompi.co/..."
              className={editorialInputClass}
            />
          </div>
          <div>
            <label className="block font-display text-[11px] font-bold uppercase mb-1">URL suscripción mensual</label>
            <input
              type="url"
              value={cfgDraft.donationMonthlyUrl || ''}
              onChange={(e) => setCfgDraft({ ...cfgDraft, donationMonthlyUrl: e.target.value })}
              placeholder="https://..."
              className={editorialInputClass}
            />
          </div>
        </div>
        <div>
          <label className="block font-display text-[11px] font-bold uppercase mb-1">
            Mensaje de campaña de apoyo
          </label>
          <textarea
            rows={2}
            value={cfgDraft.donationDescription || ''}
            onChange={(e) => setCfgDraft({ ...cfgDraft, donationDescription: e.target.value })}
            className={editorialInputClass}
          />
        </div>
      </div>

      <div>
        <label className="block font-display text-xs font-bold uppercase mb-1">
          Aviso de responsabilidad de autores
        </label>
        <textarea
          rows={2}
          value={cfgDraft.authorLiabilityNotice}
          onChange={(e) => setCfgDraft({ ...cfgDraft, authorLiabilityNotice: e.target.value })}
          className={editorialInputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Términos y condiciones</label>
          <textarea
            rows={3}
            value={cfgDraft.termsText}
            onChange={(e) => setCfgDraft({ ...cfgDraft, termsText: e.target.value })}
            className={editorialInputClass}
          />
        </div>
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">Política de privacidad</label>
          <textarea
            rows={3}
            value={cfgDraft.privacyText}
            onChange={(e) => setCfgDraft({ ...cfgDraft, privacyText: e.target.value })}
            className={editorialInputClass}
          />
        </div>
      </div>

      <EditorialButton type="submit" size="lg">
        Guardar toda la configuración
      </EditorialButton>
    </form>
  );
};
