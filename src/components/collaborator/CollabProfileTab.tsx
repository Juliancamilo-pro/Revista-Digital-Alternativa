import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Lock, Trash2, Upload } from 'lucide-react';
import { db } from '../../lib/firebase';
import {
  calculateAdultAgeFromBirthYear,
  sanitizeExternalUrl,
  uploadMediaAsset,
} from '../../lib/utils';
import {
  CollaboratorPrivacyFlags,
  CollaboratorPublic,
  CollaboratorSettings,
  OutletType,
  PoliticalAffiliationChoice,
  UserAccount,
} from '../../types/editorial';
import { EditorialImage } from '../EditorialImage';
import { EditorialButton, EditorialNotice, editorialInputClass } from '../ui/EditorialPrimitives';

const DEFAULT_PRIVACY_FLAGS: Required<CollaboratorPrivacyFlags> = {
  showInDirectory: false,
  showAvatar: false,
  showBio: false,
  showWebsite: false,
  showSocialTwitter: false,
  showSocialInstagram: false,
  showSocialYoutube: false,
  showPublicEmail: false,
  showLocation: false,
  showTopics: false,
  showJoinDate: false,
  showPostCount: false,
  showProfession: false,
  showJobTitle: false,
  showOrganization: false,
  showCityCountry: false,
  showAge: false,
  showPoliticalAffiliation: false,
  showPoliticalPartyLogo: false,
};

interface CollabProfileTabProps {
  uid: string;
  userAccount: UserAccount | null;
  collaboratorProfile: CollaboratorPublic | null;
  refreshUserDocs: () => Promise<void>;
}

export const CollabProfileTab: React.FC<CollabProfileTabProps> = ({
  uid,
  userAccount,
  collaboratorProfile,
  refreshUserDocs,
}) => {
  const [name, setName] = useState(collaboratorProfile?.name || '');
  const [outletType, setOutletType] = useState<OutletType>(
    collaboratorProfile?.outletType || 'independiente'
  );
  const [profession, setProfession] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [birthYearInput, setBirthYearInput] = useState('');

  const [politicalAffiliation, setPoliticalAffiliation] = useState<PoliticalAffiliationChoice>('');
  const [politicalPartyName, setPoliticalPartyName] = useState('');
  const [politicalPartyRole, setPoliticalPartyRole] = useState('');
  const [politicalPartyLogoUrl, setPoliticalPartyLogoUrl] = useState('');
  const [politicalConsentAccepted, setPoliticalConsentAccepted] = useState(false);
  const [politicalConsentAcceptedAt, setPoliticalConsentAcceptedAt] = useState('');
  const [partyLogoProgress, setPartyLogoProgress] = useState<number | null>(null);

  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [socialTwitter, setSocialTwitter] = useState('');
  const [socialInstagram, setSocialInstagram] = useState('');
  const [socialYoutube, setSocialYoutube] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [location, setLocation] = useState('');
  const [topicsInput, setTopicsInput] = useState('');
  const [flags, setFlags] = useState<Required<CollaboratorPrivacyFlags>>({ ...DEFAULT_PRIVACY_FLAGS });

  const [avatarProgress, setAvatarProgress] = useState<number | null>(null);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    getDoc(doc(db, 'collaborator_settings', uid))
      .then((snap) => {
        if (cancelled) return;
        const priv = snap.exists() ? (snap.data() as CollaboratorSettings) : null;
        const src = priv || collaboratorProfile;
        if (!src) return;
        setName(src.name || '');
        setOutletType(src.outletType || 'independiente');
        setProfession(src.profession || '');
        setJobTitle(src.jobTitle || '');
        setOrganization(src.organization || '');
        setCity(src.city || '');
        setCountry(src.country || '');
        setBirthYearInput(priv?.birthYear ? String(priv.birthYear) : '');
        setPoliticalAffiliation(src.politicalAffiliation || '');
        setPoliticalPartyName(src.politicalPartyName || '');
        setPoliticalPartyRole(src.politicalPartyRole || '');
        setPoliticalPartyLogoUrl(src.politicalPartyLogoUrl || '');
        setPoliticalConsentAccepted(Boolean(priv?.politicalConsentAccepted));
        setPoliticalConsentAcceptedAt(priv?.politicalConsentAcceptedAt || '');
        setBio(src.bio || '');
        setAvatarUrl(src.avatarUrl || '');
        setWebsiteUrl(src.websiteUrl || '');
        setSocialTwitter(src.socialTwitter || '');
        setSocialInstagram(src.socialInstagram || '');
        setSocialYoutube(src.socialYoutube || '');
        setPublicEmail(src.publicEmail || '');
        setLocation(src.location || '');
        setTopicsInput(Array.isArray(src.topics) ? src.topics.join(', ') : '');
        setFlags({
          showInDirectory: Boolean(src.showInDirectory),
          showAvatar: Boolean(src.showAvatar),
          showBio: Boolean(src.showBio),
          showWebsite: Boolean(src.showWebsite),
          showSocialTwitter: Boolean(src.showSocialTwitter),
          showSocialInstagram: Boolean(src.showSocialInstagram),
          showSocialYoutube: Boolean(src.showSocialYoutube),
          showPublicEmail: Boolean(src.showPublicEmail),
          showLocation: Boolean(src.showLocation),
          showTopics: Boolean(src.showTopics),
          showJoinDate: Boolean(src.showJoinDate),
          showPostCount: Boolean(src.showPostCount),
          showProfession: Boolean(src.showProfession),
          showJobTitle: Boolean(src.showJobTitle),
          showOrganization: Boolean(src.showOrganization),
          showCityCountry: Boolean(src.showCityCountry),
          showAge: Boolean(src.showAge),
          showPoliticalAffiliation: Boolean(src.showPoliticalAffiliation),
          showPoliticalPartyLogo: Boolean(src.showPoliticalPartyLogo),
        });
      })
      .catch(() => {
        if (!cancelled && collaboratorProfile) {
          setName(collaboratorProfile.name || '');
          setOutletType(collaboratorProfile.outletType || 'independiente');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [uid, collaboratorProfile]);

  const currentYear = new Date().getFullYear();
  const maxBirthYear = currentYear - 18;
  const computedAge = calculateAdultAgeFromBirthYear(birthYearInput);

  const persistProfileDocs = async (overridePolitical?: {
    choice: PoliticalAffiliationChoice;
    partyName: string;
    partyRole: string;
    partyLogoUrl: string;
    consentAccepted: boolean;
    consentAt: string;
    showPol: boolean;
    showLogo: boolean;
  }) => {
    const cleanName = name.trim().slice(0, 120);
    if (cleanName.length < 2) {
      throw new Error('El nombre público debe tener al menos 2 caracteres.');
    }

    const trimmedBirth = birthYearInput.trim();
    let validBirthYear: number | undefined;
    let publicAge: number | undefined;
    if (trimmedBirth) {
      const calc = calculateAdultAgeFromBirthYear(trimmedBirth);
      if (calc === null) {
        throw new Error(
          `El año de nacimiento debe corresponder a una persona mayor de 18 años (1900-${maxBirthYear}).`
        );
      }
      validBirthYear = Number(trimmedBirth);
      publicAge = calc;
    } else if (flags.showAge) {
      throw new Error('Ingresa tu año de nacimiento antes de activar la visibilidad de tu edad.');
    }

    const polChoice = overridePolitical ? overridePolitical.choice : politicalAffiliation;
    const cleanPartyName = (overridePolitical ? overridePolitical.partyName : politicalPartyName)
      .trim()
      .slice(0, 140);
    const cleanPartyRole = (overridePolitical ? overridePolitical.partyRole : politicalPartyRole)
      .trim()
      .slice(0, 120);
    const cleanPartyLogo = (overridePolitical ? overridePolitical.partyLogoUrl : politicalPartyLogoUrl)
      .trim()
      .slice(0, 400000);
    const consentOk = overridePolitical ? overridePolitical.consentAccepted : politicalConsentAccepted;
    const consentTime =
      polChoice === 'yes' && consentOk
        ? (overridePolitical ? overridePolitical.consentAt : politicalConsentAcceptedAt) ||
          new Date().toISOString()
        : '';

    if (polChoice === 'yes') {
      if (!cleanPartyName) {
        throw new Error('Indica el nombre del partido o movimiento político.');
      }
      if (!consentOk) {
        throw new Error(
          'Debes aceptar el consentimiento expreso (Ley 1581 de 2012) para guardar tu afiliación política.'
        );
      }
    }

    const nextFlags: Required<CollaboratorPrivacyFlags> = {
      ...flags,
      ...(overridePolitical
        ? {
            showPoliticalAffiliation: overridePolitical.showPol,
            showPoliticalPartyLogo: overridePolitical.showLogo,
          }
        : {}),
    };

    const parsedTopics = topicsInput
      .split(',')
      .map((t) => t.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 15);

    const cleanProfession = profession.trim().slice(0, 120);
    const cleanJobTitle = jobTitle.trim().slice(0, 120);
    const cleanOrg = organization.trim().slice(0, 140);
    const cleanCity = city.trim().slice(0, 80);
    const cleanCountry = country.trim().slice(0, 80);
    const cleanWebsite = websiteUrl.trim() ? sanitizeExternalUrl(websiteUrl.trim()).slice(0, 500) : '';
    const cleanAvatar = avatarUrl.trim().slice(0, 400000);
    const cleanBio = bio.trim().slice(0, 2000);
    const cleanTw = socialTwitter.trim().slice(0, 300);
    const cleanIg = socialInstagram.trim().slice(0, 300);
    const cleanYt = socialYoutube.trim().slice(0, 300);
    const cleanEmail = publicEmail.trim().slice(0, 200);
    const cleanLocation = location.trim().slice(0, 120);

    const settingsDoc: Record<string, unknown> = {
      uid,
      name: cleanName,
      outletType,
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
      politicalConsentAcceptedAt: consentTime,
      bio: cleanBio,
      avatarUrl: cleanAvatar,
      websiteUrl: cleanWebsite,
      socialTwitter: cleanTw,
      socialInstagram: cleanIg,
      socialYoutube: cleanYt,
      publicEmail: cleanEmail,
      location: cleanLocation,
      topics: parsedTopics,
      ...nextFlags,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'collaborator_settings', uid), settingsDoc);

    const existingPublic = collaboratorProfile;
    const publicDoc: Record<string, unknown> = {
      uid,
      name: cleanName,
      outletType,
      status: existingPublic?.status || userAccount?.status || 'active',
      postCount: existingPublic?.postCount ?? 0,
      createdAt: existingPublic?.createdAt || serverTimestamp(),
      ...(existingPublic?.inviteHash ? { inviteHash: existingPublic.inviteHash } : {}),
      ...(existingPublic?.directoryHidden !== undefined
        ? { directoryHidden: existingPublic.directoryHidden }
        : {}),
      ...(existingPublic?.directoryFeatured !== undefined
        ? { directoryFeatured: existingPublic.directoryFeatured }
        : {}),
      ...(existingPublic?.directoryOrder !== undefined
        ? { directoryOrder: existingPublic.directoryOrder }
        : {}),
      ...(nextFlags.showProfession && cleanProfession ? { profession: cleanProfession } : {}),
      ...(nextFlags.showJobTitle && cleanJobTitle ? { jobTitle: cleanJobTitle } : {}),
      ...(nextFlags.showOrganization && cleanOrg ? { organization: cleanOrg } : {}),
      ...(nextFlags.showCityCountry && cleanCity ? { city: cleanCity } : {}),
      ...(nextFlags.showCityCountry && cleanCountry ? { country: cleanCountry } : {}),
      ...(nextFlags.showAge && publicAge !== undefined ? { publicAge } : {}),
      ...(nextFlags.showPoliticalAffiliation && polChoice
        ? {
            politicalAffiliation: polChoice,
            ...(polChoice === 'yes' && cleanPartyName ? { politicalPartyName: cleanPartyName } : {}),
            ...(polChoice === 'yes' && cleanPartyRole ? { politicalPartyRole: cleanPartyRole } : {}),
            ...(polChoice === 'yes' && nextFlags.showPoliticalPartyLogo && cleanPartyLogo
              ? { politicalPartyLogoUrl: cleanPartyLogo }
              : {}),
          }
        : {}),
      ...(nextFlags.showBio && cleanBio ? { bio: cleanBio } : {}),
      ...(nextFlags.showAvatar && cleanAvatar ? { avatarUrl: cleanAvatar } : {}),
      ...(nextFlags.showWebsite && cleanWebsite ? { websiteUrl: cleanWebsite } : {}),
      ...(nextFlags.showSocialTwitter && cleanTw ? { socialTwitter: cleanTw } : {}),
      ...(nextFlags.showSocialInstagram && cleanIg ? { socialInstagram: cleanIg } : {}),
      ...(nextFlags.showSocialYoutube && cleanYt ? { socialYoutube: cleanYt } : {}),
      ...(nextFlags.showPublicEmail && cleanEmail ? { publicEmail: cleanEmail } : {}),
      ...(nextFlags.showLocation && cleanLocation ? { location: cleanLocation } : {}),
      ...(nextFlags.showTopics && parsedTopics.length ? { topics: parsedTopics } : {}),
      ...nextFlags,
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'collaborators_public', uid), publicDoc);
    setPoliticalConsentAcceptedAt(consentTime);
    await refreshUserDocs();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      await persistProfileDocs();
      setProfileMsg('Perfil y preferencias de privacidad guardados correctamente.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'No se pudo actualizar tu perfil. Verifica los datos.');
    }
  };

  const handleClearPoliticalData = async () => {
    setProfileMsg('');
    setProfileErr('');
    setPoliticalAffiliation('');
    setPoliticalPartyName('');
    setPoliticalPartyRole('');
    setPoliticalPartyLogoUrl('');
    setPoliticalConsentAccepted(false);
    setPoliticalConsentAcceptedAt('');
    setFlags((prev) => ({
      ...prev,
      showPoliticalAffiliation: false,
      showPoliticalPartyLogo: false,
    }));
    try {
      await persistProfileDocs({
        choice: '',
        partyName: '',
        partyRole: '',
        partyLogoUrl: '',
        consentAccepted: false,
        consentAt: '',
        showPol: false,
        showLogo: false,
      });
      setProfileMsg('Información política eliminada y consentimiento revocado correctamente.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'No se pudo eliminar la información política.');
    }
  };

  const toggleFlag = (key: keyof CollaboratorPrivacyFlags) => {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderTogglePill = (
    key: keyof CollaboratorPrivacyFlags,
    labelVisible = 'Visible',
    labelHidden = 'Oculto'
  ) => {
    const active = flags[key];
    return (
      <button
        type="button"
        onClick={() => toggleFlag(key)}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-display font-bold uppercase cursor-pointer transition-colors ${
          active
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : 'bg-[var(--editorial-surface-subtle)] text-[var(--editorial-muted)]'
        }`}
      >
        {active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
        <span>{active ? labelVisible : labelHidden}</span>
      </button>
    );
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="max-w-4xl rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-6 space-y-6"
    >
      <div className="space-y-1 border-b border-[var(--editorial-border)] pb-4">
        <h2 className="font-display text-2xl font-extrabold uppercase text-[var(--editorial-ink)]">
          Mi perfil y privacidad pública
        </h2>
        <p className="text-xs text-[var(--editorial-muted)] leading-relaxed">
          Toda información personal, laboral y política permanece oculta al público por defecto. Solo los campos cuyo interruptor marques como «Visible» aparecerán en tu ficha pública de autor.
        </p>
      </div>

      <label className="flex items-start gap-3 p-4 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] cursor-pointer">
        <input
          type="checkbox"
          checked={flags.showInDirectory}
          onChange={() => toggleFlag('showInDirectory')}
          className="mt-1"
        />
        <span className="text-sm">
          <strong className="font-display uppercase text-xs tracking-wider block">
            Aparecer en el directorio «Conozcan a nuestros colaboradores»
          </strong>
          <span className="text-xs text-[var(--editorial-muted)]">
            Si está desactivado, tu perfil no se listará en el directorio público ni en la portada.
          </span>
        </span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block font-display text-xs font-bold uppercase mb-1">
            Nombre público o del medio *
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
          <label className="block font-display text-xs font-bold uppercase mb-1">Modalidad</label>
          <select
            value={outletType}
            onChange={(e) => setOutletType(e.target.value as OutletType)}
            className={editorialInputClass}
          >
            <option value="independiente">Periodista independiente</option>
            <option value="medio">Medio o revista aliada</option>
          </select>
        </div>
        <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold uppercase">Año nac. (solo edad)</span>
            {renderTogglePill('showAge')}
          </div>
          <input
            type="number"
            min={1900}
            max={maxBirthYear}
            value={birthYearInput}
            onChange={(e) => setBirthYearInput(e.target.value)}
            placeholder={`1900 - ${maxBirthYear}`}
            className={editorialInputClass}
          />
          {computedAge !== null && (
            <p className="text-[10px] text-[var(--editorial-muted)]">
              Edad calculada: <strong>{computedAge} años</strong>
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--editorial-border)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-xs font-bold uppercase">Foto de perfil o logotipo (1:1)</span>
          {renderTogglePill('showAvatar', 'Visible públicamente', 'Oculto')}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {avatarUrl && (
            <div className="w-12 h-12 rounded-full overflow-hidden border border-[var(--editorial-border)] shrink-0">
              <EditorialImage src={avatarUrl} alt={name} fallbackTitle={name} allowInDataSaver />
            </div>
          )}
          <input
            type="text"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="URL de imagen o sube un archivo"
            className={`${editorialInputClass} flex-1 min-w-[200px]`}
          />
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] text-xs font-display font-bold uppercase cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Subir</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setProfileErr('');
                  setAvatarProgress(5);
                  try {
                    const res = await uploadMediaAsset(
                      f,
                      `avatars/${uid}`,
                      (pct) => setAvatarProgress(pct),
                      'avatar'
                    );
                    setAvatarUrl(res.url);
                  } catch (err) {
                    setProfileErr(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
                  } finally {
                    setTimeout(() => setAvatarProgress(null), 600);
                  }
                }
              }}
            />
          </label>
        </div>
        {avatarProgress !== null && (
          <div className="h-1.5 rounded-full bg-[var(--editorial-surface-subtle)] overflow-hidden">
            <div className="h-1.5 bg-[var(--editorial-primary)]" style={{ width: `${avatarProgress}%` }} />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[var(--editorial-border)] p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="font-display text-xs font-bold uppercase">Biografía corta / Línea editorial</label>
          {renderTogglePill('showBio')}
        </div>
        <textarea
          rows={3}
          maxLength={2000}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Trayectoria, enfoque periodístico o medio..."
          className={editorialInputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold uppercase">¿A qué te dedicas?</span>
            {renderTogglePill('showProfession')}
          </div>
          <input
            type="text"
            maxLength={120}
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            placeholder="Ej. Periodismo de investigación y docente"
            className={editorialInputClass}
          />
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold uppercase">Cargo o trabajo actual</span>
            {renderTogglePill('showJobTitle')}
          </div>
          <input
            type="text"
            maxLength={120}
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Ej. Reportero/a de derechos humanos"
            className={editorialInputClass}
          />
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold uppercase">Organización o medio</span>
            {renderTogglePill('showOrganization')}
          </div>
          <input
            type="text"
            maxLength={140}
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Ej. Colectivo Prensa Libre"
            className={editorialInputClass}
          />
        </div>

        <div className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold uppercase">Ciudad y país</span>
            {renderTogglePill('showCityCountry')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ciudad"
              className={editorialInputClass}
            />
            <input
              type="text"
              maxLength={80}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="País"
              className={editorialInputClass}
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--editorial-primary)] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Afiliación política (Dato sensible · Ley 1581 de 2012)</span>
            </h3>
            <p className="text-[11px] text-[var(--editorial-muted)] mt-0.5">
              ¿Perteneces a algún partido o movimiento político? Esta respuesta es voluntaria.
            </p>
          </div>
          {renderTogglePill('showPoliticalAffiliation', 'Visible al público', 'Privado')}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
              onClick={() => {
                setPoliticalAffiliation(val);
                if (val !== 'yes') setPoliticalConsentAccepted(false);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-display font-bold uppercase cursor-pointer transition-colors ${
                politicalAffiliation === val
                  ? 'border-[var(--editorial-primary)] bg-[var(--editorial-primary)] text-white'
                  : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {politicalAffiliation === 'yes' && (
          <div className="space-y-3 pt-2 border-t border-[var(--editorial-border)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-display text-[11px] font-bold uppercase mb-1">
                  Partido o movimiento político *
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={politicalPartyName}
                  onChange={(e) => setPoliticalPartyName(e.target.value)}
                  placeholder="Nombre de la organización"
                  className={editorialInputClass}
                />
              </div>
              <div>
                <label className="block font-display text-[11px] font-bold uppercase mb-1">
                  Cargo o rol dentro de él
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={politicalPartyRole}
                  onChange={(e) => setPoliticalPartyRole(e.target.value)}
                  placeholder="Ej. Militante, vocería..."
                  className={editorialInputClass}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[11px] font-bold uppercase">Logo o foto del partido</span>
                {renderTogglePill('showPoliticalPartyLogo', 'Logo visible', 'Logo oculto')}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {politicalPartyLogoUrl && (
                  <img
                    src={sanitizeExternalUrl(politicalPartyLogoUrl)}
                    alt="Logo del partido"
                    className="w-10 h-10 rounded-lg object-contain border border-[var(--editorial-border)] bg-white p-0.5"
                  />
                )}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--editorial-ink)] text-[var(--editorial-paper)] text-[11px] font-display font-bold uppercase cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Subir logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setProfileErr('');
                      setPartyLogoProgress(5);
                      try {
                        const res = await uploadMediaAsset(
                          f,
                          `party_logos/${uid}`,
                          (pct) => setPartyLogoProgress(pct),
                          'party_logo'
                        );
                        setPoliticalPartyLogoUrl(res.url);
                      } catch (err) {
                        setProfileErr(err instanceof Error ? err.message : 'No se pudo subir el logo político.');
                      } finally {
                        setTimeout(() => setPartyLogoProgress(null), 600);
                      }
                    }}
                  />
                </label>
                {politicalPartyLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setPoliticalPartyLogoUrl('')}
                    className="text-[11px] font-display font-bold uppercase text-red-600 cursor-pointer"
                  >
                    Quitar logo
                  </button>
                )}
              </div>
              {partyLogoProgress !== null && (
                <div className="h-1.5 rounded-full bg-[var(--editorial-surface-subtle)] overflow-hidden">
                  <div className="h-1.5 bg-[var(--editorial-primary)]" style={{ width: `${partyLogoProgress}%` }} />
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 cursor-pointer text-xs leading-relaxed">
              <input
                type="checkbox"
                checked={politicalConsentAccepted}
                onChange={(e) => setPoliticalConsentAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>Autorización expresa (Ley 1581 de 2012):</strong> Consiento el tratamiento de mi afiliación política como dato sensible para archivo administrativo de transparencia editorial.
                {politicalConsentAcceptedAt && (
                  <span className="block text-[10px] text-[var(--editorial-muted)] mt-0.5">
                    Registrado: {new Date(politicalConsentAcceptedAt).toLocaleDateString('es-CO')}
                  </span>
                )}
              </span>
            </label>
          </div>
        )}

        {politicalAffiliation && (
          <button
            type="button"
            onClick={handleClearPoliticalData}
            className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase text-red-600 hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Eliminar mi afiliación política y revocar consentimiento</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(
          [
            ['Sitio web', websiteUrl, setWebsiteUrl, 'showWebsite', 'https://...', 'url'],
            ['Correo público de contacto', publicEmail, setPublicEmail, 'showPublicEmail', 'contacto@ejemplo.org', 'email'],
            ['Región / Territorio libre', location, setLocation, 'showLocation', 'Ej. Tolima y centro andino', 'text'],
            ['Temas de especialización (coma)', topicsInput, setTopicsInput, 'showTopics', 'Derechos humanos, economía, territorio', 'text'],
            ['X / Twitter', socialTwitter, setSocialTwitter, 'showSocialTwitter', '@usuario o https://...', 'text'],
            ['Instagram', socialInstagram, setSocialInstagram, 'showSocialInstagram', '@usuario o https://...', 'text'],
            ['YouTube', socialYoutube, setSocialYoutube, 'showSocialYoutube', 'Canal o https://...', 'text'],
          ] as const
        ).map(([label, val, setter, flagKey, placeholder, inputType]) => (
          <div key={flagKey} className="rounded-xl border border-[var(--editorial-border)] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] font-bold uppercase">{label}</span>
              {renderTogglePill(flagKey)}
            </div>
            <input
              type={inputType}
              value={val}
              onChange={(e) => setter(e.target.value)}
              placeholder={placeholder}
              className={editorialInputClass}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-5 pt-1 text-xs font-display font-bold uppercase">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={flags.showPostCount}
            onChange={() => toggleFlag('showPostCount')}
          />
          <span>Mostrar número de publicaciones</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={flags.showJoinDate}
            onChange={() => toggleFlag('showJoinDate')}
          />
          <span>Mostrar fecha de ingreso a la red</span>
        </label>
      </div>

      <EditorialButton type="submit" size="md">
        Guardar perfil y privacidad
      </EditorialButton>
      {profileErr && <EditorialNotice tone="error">{profileErr}</EditorialNotice>}
      {profileMsg && <EditorialNotice tone="success">{profileMsg}</EditorialNotice>}
    </form>
  );
};
