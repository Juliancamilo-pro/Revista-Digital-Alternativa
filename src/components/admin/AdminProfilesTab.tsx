import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Eye, EyeOff } from 'lucide-react';
import { logAdminActivity } from '../../lib/activityLog';
import { db } from '../../lib/firebase';
import {
  calculateAdultAgeFromBirthYear,
  sanitizeExternalUrl,
  uploadMediaAsset,
} from '../../lib/utils';
import {
  AdminIdentityId,
  AdminPrivateIdentity,
  AdminPublicIdentity,
  CollaboratorPrivacyFlags,
  OutletType,
  PoliticalAffiliationChoice,
} from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';
import { EditorialButton, SectionHeader, editorialInputClass } from '../ui/EditorialPrimitives';
import { VerifiedBadge } from '../VerifiedBadge';

interface AdminProfilesTabProps {
  adminIdentities: Record<AdminIdentityId, AdminPublicIdentity>;
  adminPrivateMap: Partial<Record<AdminIdentityId, AdminPrivateIdentity>>;
  adminUid: string;
  adminActorName: string;
  onNavigate: (path: string) => void;
  onNotify: (msg: string) => void;
}

function buildPrivateDraftFromPublic(pub: AdminPublicIdentity): AdminPrivateIdentity {
  return {
    ...pub,
    showAvatar: pub.showAvatar !== undefined ? pub.showAvatar : Boolean(pub.avatarUrl),
    showBio: pub.showBio !== undefined ? pub.showBio : Boolean(pub.bio),
    showWebsite: pub.showWebsite !== undefined ? pub.showWebsite : Boolean(pub.websiteUrl),
    showSocialTwitter: pub.showSocialTwitter !== undefined ? pub.showSocialTwitter : Boolean(pub.socialTwitter),
    showSocialInstagram:
      pub.showSocialInstagram !== undefined ? pub.showSocialInstagram : Boolean(pub.socialInstagram),
    showSocialYoutube: pub.showSocialYoutube !== undefined ? pub.showSocialYoutube : Boolean(pub.socialYoutube),
    showPublicEmail: pub.showPublicEmail !== undefined ? pub.showPublicEmail : Boolean(pub.publicEmail),
    showLocation: pub.showLocation !== undefined ? pub.showLocation : Boolean(pub.location),
    showTopics: pub.showTopics !== undefined ? pub.showTopics : Boolean(pub.topics?.length),
    showProfession: Boolean(pub.showProfession),
    showJobTitle: Boolean(pub.showJobTitle),
    showOrganization: Boolean(pub.showOrganization),
    showCityCountry: Boolean(pub.showCityCountry),
    showAge: Boolean(pub.showAge),
    showPoliticalAffiliation: Boolean(pub.showPoliticalAffiliation),
    showPoliticalPartyLogo: Boolean(pub.showPoliticalPartyLogo),
  };
}

export const AdminProfilesTab: React.FC<AdminProfilesTabProps> = ({
  adminIdentities,
  adminPrivateMap,
  adminUid,
  adminActorName,
  onNavigate,
  onNotify,
}) => {
  const [identityDrafts, setIdentityDrafts] = useState<Record<AdminIdentityId, AdminPrivateIdentity>>({
    owner: adminPrivateMap.owner || buildPrivateDraftFromPublic(adminIdentities.owner),
    magazine: adminPrivateMap.magazine || buildPrivateDraftFromPublic(adminIdentities.magazine),
  });
  const [identityTopicsInput, setIdentityTopicsInput] = useState<Record<AdminIdentityId, string>>({
    owner: ((adminPrivateMap.owner || adminIdentities.owner).topics || []).join(', '),
    magazine: ((adminPrivateMap.magazine || adminIdentities.magazine).topics || []).join(', '),
  });
  const [identityAvatarProgress, setIdentityAvatarProgress] = useState<Record<AdminIdentityId, number | null>>({
    owner: null,
    magazine: null,
  });
  const [identityPartyProgress, setIdentityPartyProgress] = useState<Record<AdminIdentityId, number | null>>({
    owner: null,
    magazine: null,
  });

  useEffect(() => {
    setIdentityDrafts((prev) => ({
      owner:
        adminPrivateMap.owner ||
        (prev.owner?.birthYear !== undefined || prev.owner?.profession !== undefined
          ? prev.owner
          : buildPrivateDraftFromPublic(adminIdentities.owner)),
      magazine:
        adminPrivateMap.magazine ||
        (prev.magazine?.birthYear !== undefined || prev.magazine?.profession !== undefined
          ? prev.magazine
          : buildPrivateDraftFromPublic(adminIdentities.magazine)),
    }));
    setIdentityTopicsInput({
      owner: ((adminPrivateMap.owner || adminIdentities.owner).topics || []).join(', '),
      magazine: ((adminPrivateMap.magazine || adminIdentities.magazine).topics || []).join(', '),
    });
  }, [adminIdentities, adminPrivateMap]);

  return (
    <div className="space-y-6">
      <SectionHeader
        kicker="Identidades editoriales duales"
        title="Perfiles del administrador y privacidad"
        subtitle="Administra tu identidad personal e institucional. Todo dato nuevo inicia oculto; tu año de nacimiento y registro de consentimiento nunca se publican."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['owner', 'magazine'] as const).map((idKey) => {
          const draft = identityDrafts[idKey];
          const progress = identityAvatarProgress[idKey];
          const pLogoProgress = identityPartyProgress[idKey];
          const maxBirthYear = new Date().getFullYear() - 18;
          const calcAge = calculateAdultAgeFromBirthYear(draft.birthYear);

          const updateDraft = (patch: Partial<AdminPrivateIdentity>) =>
            setIdentityDrafts((prev) => ({ ...prev, [idKey]: { ...prev[idKey], ...patch } }));

          const toggleAdminFlag = (flagKey: keyof CollaboratorPrivacyFlags) => {
            updateDraft({ [flagKey]: !draft[flagKey] } as Partial<AdminPrivateIdentity>);
          };

          const renderPrivacyBadge = (flagKey: keyof CollaboratorPrivacyFlags) => {
            const active = Boolean(draft[flagKey]);
            return (
              <button
                type="button"
                onClick={() => toggleAdminFlag(flagKey)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-display font-bold uppercase cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]'
                }`}
              >
                {active ? <Eye className="w-3 h-3" aria-hidden="true" /> : <EyeOff className="w-3 h-3" aria-hidden="true" />}
                <span>{active ? 'Público' : 'Oculto'}</span>
              </button>
            );
          };

          const saveAdminIdentity = async (overridePolitical?: {
            choice: PoliticalAffiliationChoice;
            partyName: string;
            partyRole: string;
            partyLogoUrl: string;
            consent: boolean;
            consentAt: string;
            showPol: boolean;
            showLogo: boolean;
          }) => {
            const cleanName = (draft.name || '').trim().slice(0, 120);
            if (cleanName.length < 2) {
              onNotify('El nombre público debe tener al menos 2 caracteres.');
              return;
            }

            let validBirthYear: number | undefined;
            let publicAge: number | undefined;
            if (draft.birthYear !== undefined && String(draft.birthYear).trim() !== '') {
              const age = calculateAdultAgeFromBirthYear(draft.birthYear);
              if (age === null) {
                onNotify(
                  `El año de nacimiento debe corresponder a una persona mayor de 18 años (1900-${maxBirthYear}).`
                );
                return;
              }
              validBirthYear = Number(draft.birthYear);
              publicAge = age;
            } else if (draft.showAge) {
              onNotify('Ingresa un año de nacimiento válido antes de mostrar la edad al público.');
              return;
            }

            const polChoice: PoliticalAffiliationChoice = overridePolitical
              ? overridePolitical.choice
              : draft.politicalAffiliation || '';
            const cleanPartyName = (
              overridePolitical ? overridePolitical.partyName : draft.politicalPartyName || ''
            )
              .trim()
              .slice(0, 140);
            const cleanPartyRole = (
              overridePolitical ? overridePolitical.partyRole : draft.politicalPartyRole || ''
            )
              .trim()
              .slice(0, 120);
            const cleanPartyLogo = (
              overridePolitical ? overridePolitical.partyLogoUrl : draft.politicalPartyLogoUrl || ''
            )
              .trim()
              .slice(0, 400000);
            const consentOk = overridePolitical
              ? overridePolitical.consent
              : Boolean(draft.politicalConsentAccepted);
            const consentAt =
              polChoice === 'yes' && consentOk
                ? (overridePolitical ? overridePolitical.consentAt : draft.politicalConsentAcceptedAt) ||
                  new Date().toISOString()
                : '';

            if (polChoice === 'yes') {
              if (!cleanPartyName) {
                onNotify('Indica el nombre del partido o movimiento político.');
                return;
              }
              if (!consentOk) {
                onNotify('Debes marcar el consentimiento expreso (Ley 1581 de 2012) para guardar afiliación política.');
                return;
              }
            }

            const parsedTopics = (identityTopicsInput[idKey] || '')
              .split(',')
              .map((t) => t.trim().slice(0, 40))
              .filter(Boolean)
              .slice(0, 15);

            const cleanRoleTitle = (draft.roleTitle || '').trim().slice(0, 120);
            const cleanProfession = (draft.profession || '').trim().slice(0, 120);
            const cleanJobTitle = (draft.jobTitle || '').trim().slice(0, 120);
            const cleanOrg = (draft.organization || '').trim().slice(0, 140);
            const cleanCity = (draft.city || '').trim().slice(0, 80);
            const cleanCountry = (draft.country || '').trim().slice(0, 80);
            const cleanBio = (draft.bio || '').trim().slice(0, 2000);
            const cleanAvatar = (draft.avatarUrl || '').trim().slice(0, 400000);
            const cleanWebsite = draft.websiteUrl?.trim()
              ? sanitizeExternalUrl(draft.websiteUrl.trim()).slice(0, 500)
              : '';
            const cleanTw = (draft.socialTwitter || '').trim().slice(0, 300);
            const cleanIg = (draft.socialInstagram || '').trim().slice(0, 300);
            const cleanYt = (draft.socialYoutube || '').trim().slice(0, 300);
            const cleanEmail = (draft.publicEmail || '').trim().slice(0, 200);
            const cleanLocation = (draft.location || '').trim().slice(0, 120);

            const flagsObj = {
              showInDirectory: draft.showInDirectory !== false,
              showAvatar: Boolean(draft.showAvatar),
              showBio: Boolean(draft.showBio),
              showWebsite: Boolean(draft.showWebsite),
              showSocialTwitter: Boolean(draft.showSocialTwitter),
              showSocialInstagram: Boolean(draft.showSocialInstagram),
              showSocialYoutube: Boolean(draft.showSocialYoutube),
              showPublicEmail: Boolean(draft.showPublicEmail),
              showLocation: Boolean(draft.showLocation),
              showTopics: Boolean(draft.showTopics),
              showProfession: Boolean(draft.showProfession),
              showJobTitle: Boolean(draft.showJobTitle),
              showOrganization: Boolean(draft.showOrganization),
              showCityCountry: Boolean(draft.showCityCountry),
              showAge: Boolean(draft.showAge),
              showPoliticalAffiliation: overridePolitical
                ? overridePolitical.showPol
                : Boolean(draft.showPoliticalAffiliation),
              showPoliticalPartyLogo: overridePolitical
                ? overridePolitical.showLogo
                : Boolean(draft.showPoliticalPartyLogo),
            };

            try {
              const batch = writeBatch(db);
              batch.set(doc(db, 'admin_private', idKey), {
                id: idKey,
                identityType: idKey,
                name: cleanName,
                roleTitle: cleanRoleTitle,
                outletType: draft.outletType === 'medio' ? 'medio' : 'independiente',
                profession: cleanProfession,
                jobTitle: cleanJobTitle,
                organization: cleanOrg,
                city: cleanCity,
                country: cleanCountry,
                ...(validBirthYear !== undefined ? { birthYear: validBirthYear } : {}),
                politicalAffiliation: polChoice,
                politicalPartyName: polChoice === 'yes' ? cleanPartyName : '',
                politicalPartyRole: polChoice === 'yes' ? cleanPartyRole : '',
                politicalPartyLogoUrl: polChoice === 'yes' ? cleanPartyLogo : '',
                politicalConsentAccepted: polChoice === 'yes' ? Boolean(consentOk) : false,
                politicalConsentAcceptedAt: consentAt,
                bio: cleanBio,
                avatarUrl: cleanAvatar,
                websiteUrl: cleanWebsite,
                socialTwitter: cleanTw,
                socialInstagram: cleanIg,
                socialYoutube: cleanYt,
                publicEmail: cleanEmail,
                location: cleanLocation,
                topics: parsedTopics,
                ...flagsObj,
                updatedAt: serverTimestamp(),
              });

              batch.set(doc(db, 'admin_identities', idKey), {
                id: idKey,
                identityType: idKey,
                name: cleanName,
                roleTitle: cleanRoleTitle,
                outletType: draft.outletType === 'medio' ? 'medio' : 'independiente',
                ...(flagsObj.showProfession && cleanProfession ? { profession: cleanProfession } : {}),
                ...(flagsObj.showJobTitle && cleanJobTitle ? { jobTitle: cleanJobTitle } : {}),
                ...(flagsObj.showOrganization && cleanOrg ? { organization: cleanOrg } : {}),
                ...(flagsObj.showCityCountry && cleanCity ? { city: cleanCity } : {}),
                ...(flagsObj.showCityCountry && cleanCountry ? { country: cleanCountry } : {}),
                ...(flagsObj.showAge && publicAge !== undefined ? { publicAge } : {}),
                ...(flagsObj.showPoliticalAffiliation && polChoice
                  ? {
                      politicalAffiliation: polChoice,
                      ...(polChoice === 'yes' && cleanPartyName ? { politicalPartyName: cleanPartyName } : {}),
                      ...(polChoice === 'yes' && cleanPartyRole ? { politicalPartyRole: cleanPartyRole } : {}),
                      ...(polChoice === 'yes' && flagsObj.showPoliticalPartyLogo && cleanPartyLogo
                        ? { politicalPartyLogoUrl: cleanPartyLogo }
                        : {}),
                    }
                  : {}),
                ...(flagsObj.showBio && cleanBio ? { bio: cleanBio } : {}),
                ...(flagsObj.showAvatar && cleanAvatar ? { avatarUrl: cleanAvatar } : {}),
                ...(flagsObj.showWebsite && cleanWebsite ? { websiteUrl: cleanWebsite } : {}),
                ...(flagsObj.showSocialTwitter && cleanTw ? { socialTwitter: cleanTw } : {}),
                ...(flagsObj.showSocialInstagram && cleanIg ? { socialInstagram: cleanIg } : {}),
                ...(flagsObj.showSocialYoutube && cleanYt ? { socialYoutube: cleanYt } : {}),
                ...(flagsObj.showPublicEmail && cleanEmail ? { publicEmail: cleanEmail } : {}),
                ...(flagsObj.showLocation && cleanLocation ? { location: cleanLocation } : {}),
                ...(flagsObj.showTopics && parsedTopics.length ? { topics: parsedTopics } : {}),
                ...flagsObj,
                updatedAt: serverTimestamp(),
              });

              await batch.commit();
              await logAdminActivity(
                adminUid,
                adminActorName,
                'Identidad editorial actualizada',
                `Perfil ${idKey === 'owner' ? 'personal' : 'de revista'}: ${cleanName}`
              );
              onNotify(`Perfil "${cleanName}" guardado con su configuración de privacidad.`);
            } catch {
              onNotify('No se pudo guardar la identidad editorial.');
            }
          };

          return (
            <form
              key={idKey}
              onSubmit={(e) => {
                e.preventDefault();
                saveAdminIdentity();
              }}
              className="rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--editorial-border)] pb-3">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                    {idKey === 'owner' ? 'Identidad personal (Propietario)' : 'Identidad institucional (Revista)'}
                  </p>
                  <h3 className="font-display text-xl font-extrabold uppercase flex items-center gap-1.5 mt-0.5">
                    <span>{draft.name}</span>
                    <VerifiedBadge size="sm" />
                  </h3>
                </div>
                <EditorialButton variant="secondary" size="sm" onClick={() => onNavigate(`/colaborador/${idKey}`)}>
                  Ver perfil
                </EditorialButton>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase mb-1">Nombre público *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={draft.name}
                    onChange={(e) => updateDraft({ name: e.target.value })}
                    className={editorialInputClass}
                  />
                </div>
                <div>
                  <label className="block font-display text-[11px] font-bold uppercase mb-1">Modalidad y rol</label>
                  <div className="flex gap-2">
                    <select
                      value={draft.outletType}
                      onChange={(e) => updateDraft({ outletType: e.target.value as OutletType })}
                      className="w-1/2 px-2.5 py-2 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                    >
                      <option value="independiente">Independiente</option>
                      <option value="medio">Medio</option>
                    </select>
                    <input
                      type="text"
                      maxLength={120}
                      value={draft.roleTitle || ''}
                      onChange={(e) => updateDraft({ roleTitle: e.target.value })}
                      placeholder="Rol visible"
                      className="w-1/2 px-2.5 py-2 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase">Foto o emblema (1:1)</span>
                  {renderPrivacyBadge('showAvatar')}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {draft.avatarUrl && (
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--editorial-border)] shrink-0">
                      <EditorialImage
                        src={draft.avatarUrl}
                        alt={draft.name}
                        fallbackTitle={draft.name}
                        allowInDataSaver
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    value={draft.avatarUrl || ''}
                    onChange={(e) => updateDraft({ avatarUrl: e.target.value })}
                    placeholder="URL o subir archivo"
                    className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                  />
                  <label className="px-3 py-1.5 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] font-display text-[11px] font-bold uppercase cursor-pointer">
                    Subir
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setIdentityAvatarProgress((p) => ({ ...p, [idKey]: 5 }));
                        try {
                          const res = await uploadMediaAsset(
                            f,
                            `admin_identities/${idKey}`,
                            (pct) => setIdentityAvatarProgress((p) => ({ ...p, [idKey]: pct })),
                            'avatar'
                          );
                          updateDraft({ avatarUrl: res.url });
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
                        } finally {
                          setTimeout(() => setIdentityAvatarProgress((p) => ({ ...p, [idKey]: null })), 600);
                        }
                      }}
                    />
                  </label>
                </div>
                {progress !== null && (
                  <div className="h-1.5 rounded-full bg-[var(--editorial-surface-subtle)] overflow-hidden">
                    <div className="h-1.5 bg-[var(--editorial-primary)]" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold uppercase">Biografía corta</span>
                  {renderPrivacyBadge('showBio')}
                </div>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={draft.bio || ''}
                  onChange={(e) => updateDraft({ bio: e.target.value })}
                  className={`${editorialInputClass} py-2 text-xs`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase">¿A qué se dedica?</span>
                    {renderPrivacyBadge('showProfession')}
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    value={draft.profession || ''}
                    onChange={(e) => updateDraft({ profession: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                  />
                </div>
                <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase">Cargo actual</span>
                    {renderPrivacyBadge('showJobTitle')}
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    value={draft.jobTitle || ''}
                    onChange={(e) => updateDraft({ jobTitle: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                  />
                </div>
                <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase">Organización / medio</span>
                    {renderPrivacyBadge('showOrganization')}
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={draft.organization || ''}
                    onChange={(e) => updateDraft({ organization: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                  />
                </div>
                <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase">Año nac. (solo edad)</span>
                    {renderPrivacyBadge('showAge')}
                  </div>
                  <input
                    type="number"
                    min={1900}
                    max={maxBirthYear}
                    value={draft.birthYear ?? ''}
                    onChange={(e) =>
                      updateDraft({ birthYear: e.target.value ? Number(e.target.value) : undefined })
                    }
                    placeholder="Ej. 1990"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                  />
                  {calcAge !== null && (
                    <p className="text-[10px] text-[var(--editorial-muted)]">
                      Edad pública si se activa: {calcAge} años
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[10px] font-bold uppercase">Ciudad y país</span>
                    {renderPrivacyBadge('showCityCountry')}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.city || ''}
                      onChange={(e) => updateDraft({ city: e.target.value })}
                      placeholder="Ciudad"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                    />
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.country || ''}
                      onChange={(e) => updateDraft({ country: e.target.value })}
                      placeholder="País"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[11px] font-bold uppercase text-[var(--editorial-primary)]">
                    Afiliación política (opcional · Ley 1581)
                  </span>
                  {renderPrivacyBadge('showPoliticalAffiliation')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['no', 'No'],
                      ['yes', 'Sí'],
                      ['prefer_not_to_say', 'Prefiero no decirlo'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        updateDraft({
                          politicalAffiliation: val,
                          ...(val !== 'yes' ? { politicalConsentAccepted: false } : {}),
                        })
                      }
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-display font-bold uppercase cursor-pointer ${
                        draft.politicalAffiliation === val
                          ? 'bg-[var(--editorial-primary)] text-white border-[var(--editorial-primary)]'
                          : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {draft.politicalAffiliation === 'yes' && (
                  <div className="space-y-2 pt-2 border-t border-[var(--editorial-border)]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={draft.politicalPartyName || ''}
                        onChange={(e) => updateDraft({ politicalPartyName: e.target.value })}
                        placeholder="Partido o movimiento *"
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                      />
                      <input
                        type="text"
                        maxLength={120}
                        value={draft.politicalPartyRole || ''}
                        onChange={(e) => updateDraft({ politicalPartyRole: e.target.value })}
                        placeholder="Rol o cargo (opcional)"
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--editorial-surface)] border border-[var(--editorial-border)] text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {draft.politicalPartyLogoUrl && (
                          <img
                            src={sanitizeExternalUrl(draft.politicalPartyLogoUrl)}
                            alt="Logo partido"
                            className="w-8 h-8 rounded object-contain border border-[var(--editorial-border)] bg-white"
                          />
                        )}
                        <label className="px-2.5 py-1 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] text-[10px] font-display font-bold uppercase cursor-pointer">
                          Subir logo partido
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              setIdentityPartyProgress((p) => ({ ...p, [idKey]: 5 }));
                              try {
                                const res = await uploadMediaAsset(
                                  f,
                                  `party_logos/${adminUid}`,
                                  (pct) => setIdentityPartyProgress((p) => ({ ...p, [idKey]: pct })),
                                  'party_logo'
                                );
                                updateDraft({ politicalPartyLogoUrl: res.url });
                              } catch (err) {
                                onNotify(err instanceof Error ? err.message : 'No se pudo subir logo.');
                              } finally {
                                setTimeout(
                                  () => setIdentityPartyProgress((p) => ({ ...p, [idKey]: null })),
                                  600
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      {renderPrivacyBadge('showPoliticalPartyLogo')}
                    </div>
                    {pLogoProgress !== null && (
                      <div className="h-1 rounded-full bg-[var(--editorial-surface)] overflow-hidden">
                        <div className="h-1 bg-[var(--editorial-primary)]" style={{ width: `${pLogoProgress}%` }} />
                      </div>
                    )}
                    <label className="flex items-start gap-2 text-[11px] leading-snug cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.politicalConsentAccepted)}
                        onChange={(e) => updateDraft({ politicalConsentAccepted: e.target.checked })}
                        className="mt-0.5"
                      />
                      <span>
                        <strong>Consentimiento Ley 1581:</strong> Autorizo guardar esta afiliación y mostrarla únicamente si activo su visibilidad pública.
                      </span>
                    </label>
                  </div>
                )}

                {draft.politicalAffiliation && (
                  <button
                    type="button"
                    onClick={() => {
                      updateDraft({
                        politicalAffiliation: '',
                        politicalPartyName: '',
                        politicalPartyRole: '',
                        politicalPartyLogoUrl: '',
                        politicalConsentAccepted: false,
                        politicalConsentAcceptedAt: '',
                        showPoliticalAffiliation: false,
                        showPoliticalPartyLogo: false,
                      });
                      saveAdminIdentity({
                        choice: '',
                        partyName: '',
                        partyRole: '',
                        partyLogoUrl: '',
                        consent: false,
                        consentAt: '',
                        showPol: false,
                        showLogo: false,
                      });
                    }}
                    className="text-[10px] font-display font-bold uppercase text-red-600 hover:underline cursor-pointer"
                  >
                    Borrar afiliación política y revocar consentimiento
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    ['Sitio web', 'websiteUrl', 'showWebsite', 'https://...'],
                    ['Correo público', 'publicEmail', 'showPublicEmail', 'contacto@...'],
                    ['X / Twitter', 'socialTwitter', 'showSocialTwitter', '@usuario'],
                    ['Instagram', 'socialInstagram', 'showSocialInstagram', '@usuario'],
                    ['YouTube', 'socialYoutube', 'showSocialYoutube', 'Canal o URL'],
                    ['Territorio libre', 'location', 'showLocation', 'Bogotá / Colombia'],
                  ] as const
                ).map(([label, fieldKey, flagKey, placeholder]) => (
                  <div key={fieldKey} className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[10px] font-bold uppercase">{label}</span>
                      {renderPrivacyBadge(flagKey)}
                    </div>
                    <input
                      type="text"
                      value={(draft[fieldKey] as string) || ''}
                      onChange={(e) =>
                        updateDraft({ [fieldKey]: e.target.value } as Partial<AdminPrivateIdentity>)
                      }
                      placeholder={placeholder}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--editorial-border)] p-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] font-bold uppercase">
                    Temas (separados por coma)
                  </span>
                  {renderPrivacyBadge('showTopics')}
                </div>
                <input
                  type="text"
                  value={identityTopicsInput[idKey]}
                  onChange={(e) =>
                    setIdentityTopicsInput((prev) => ({ ...prev, [idKey]: e.target.value }))
                  }
                  placeholder="Política, investigación, crónica"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--editorial-paper)] border border-[var(--editorial-border)] text-xs"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-display font-bold uppercase cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showInDirectory !== false}
                  onChange={(e) => updateDraft({ showInDirectory: e.target.checked })}
                />
                <span>Mostrar en el directorio «Conozcan a nuestros colaboradores»</span>
              </label>

              <div>
                <EditorialButton type="submit">Guardar identidad y privacidad</EditorialButton>
              </div>
            </form>
          );
        })}
      </div>
    </div>
  );
};
