import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageSquareQuote,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE } from './ui/EditorialMotion';
import { useAuth } from '../context/AuthContext';
import { useDataSaver } from '../context/DataSaverContext';
import { useSite } from '../context/SiteContext';
import { parseMediaUrlMeta, sanitizeExternalUrl } from '../lib/utils';
import { TricolorHairline } from './TolimaAccents';
import {
  EditorialButton,
  EditorialModal,
  EditorialNotice,
  editorialInputClass,
} from './ui/EditorialPrimitives';

type AuthMode = 'login' | 'register' | 'reset';

function evaluatePasswordStrength(pwd: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!pwd) {
    return {
      score: 0,
      label: '',
      barClass: 'bg-transparent',
      textClass: 'text-[var(--editorial-muted)]',
    };
  }
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  if (clamped === 1) {
    return {
      score: 1,
      label: 'Seguridad: Débil',
      barClass: 'bg-red-600',
      textClass: 'text-red-700 dark:text-red-400',
    };
  }
  if (clamped === 2) {
    return {
      score: 2,
      label: 'Seguridad: Media',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  if (clamped === 3) {
    return {
      score: 3,
      label: 'Seguridad: Fuerte',
      barClass: 'bg-emerald-600',
      textClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  return {
    score: 4,
    label: 'Seguridad: Excelente',
    barClass: 'bg-emerald-600',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  };
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
    />
    <path
      fill="#34A853"
      d="M3.6 7.4l3.2 2.3C7.7 7.8 9.7 6.5 12 6.5c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.9 14.6 3 12 3 8.2 3 4.9 5.1 3.6 7.4z"
    />
    <path
      fill="#FBBC05"
      d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4.1l-3.2 2.5c1.4 3 4.5 5.3 8.7 5.3z"
    />
    <path
      fill="#4285F4"
      d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2 2.9l2.9 2.4c1.7-1.6 2.8-4 2.8-7.6z"
    />
  </svg>
);

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, navigate, siteConfig } = useSite();
  const { isDataSaverActive } = useDataSaver();
  const {
    loginWithEmail,
    loginWithGoogle,
    registerReader,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const customLogo = parseMediaUrlMeta(sanitizeExternalUrl(siteConfig.logoUrl || '')).cleanUrl;
  const logoSrc = customLogo || '/brand-mark.png';

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const resetMessages = () => {
    setError('');
    setSuccessMsg('');
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    resetMessages();
  };

  const handleClose = () => {
    resetMessages();
    setAuthModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        setAuthModalOpen(false);
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Las contraseñas no coinciden.');
        }
        await registerReader(name, email, password);
        setSuccessMsg('Cuenta creada. Revisa tu correo para verificar tu dirección.');
        setTimeout(() => setAuthModalOpen(false), 1200);
      } else {
        await sendPasswordReset(email);
        setSuccessMsg('Hemos enviado un enlace de recuperación a tu correo electrónico.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la solicitud.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    resetMessages();
    setBusy(true);
    try {
      await loginWithGoogle();
      setAuthModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setBusy(false);
    }
  };

  const modalTitle =
    mode === 'login'
      ? 'Ingresa a tu cuenta'
      : mode === 'register'
      ? 'Crea tu cuenta de lector'
      : 'Recuperar contraseña';

  const modalSubtitle =
    mode === 'login'
      ? 'Accede a tus artículos guardados, comentarios y redacción.'
      : mode === 'register'
      ? 'Guarda investigaciones, debate en comunidad y sigue series editoriales.'
      : 'Ingresa tu correo registrado y te enviaremos un enlace seguro para restablecer tu clave.';

  return (
    <EditorialModal
      open={authModalOpen}
      onClose={handleClose}
      title={modalTitle}
      maxWidthClass="max-w-4xl"
      mobileBottomSheet
      hideHeader
      panelClassName="overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Panel editorial izquierdo (solo escritorio) */}
        <aside className="hidden md:flex md:col-span-5 flex-col justify-between bg-[#111111] text-[#F4F1EA] relative overflow-hidden border-r border-white/10">
          <div
            className="absolute inset-0 tolima-weave-bg opacity-45 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#B91C1C]/35 via-transparent to-black/75 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <TricolorHairline />
            <div className="p-8 space-y-6">
              <div className="flex items-center gap-3">
                <img
                  src={logoSrc}
                  alt={siteConfig.siteName}
                  width={42}
                  height={42}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-contain bg-white p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#FCA5A5]">
                    Edición digital
                  </p>
                  <p className="font-display text-lg font-extrabold uppercase tracking-tight leading-none text-white truncate">
                    {siteConfig.siteName}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight leading-[1.02] headline-balance text-white">
                  Periodismo independiente desde el territorio
                </h2>
                <p className="font-editorial text-sm text-neutral-300 leading-relaxed">
                  Investigación propia, crónica social y análisis crítico sin pauta corporativa ni algoritmos opacos.
                </p>
              </div>

              <ul className="space-y-3.5 pt-2 border-t border-white/10 text-xs text-neutral-200">
                <li className="flex items-start gap-2.5">
                  <BookmarkCheck className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Guarda reportajes y crónicas sincronizadas entre dispositivos.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MessageSquareQuote className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Participa en el debate público con identidad verificada.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Datos protegidos conforme a la Ley 1581 de 2012 en Colombia.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="relative z-10 px-8 py-5 border-t border-white/10 bg-black/35">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">
              Hecho en el Tolima, para Colombia
            </p>
          </div>
        </aside>

        {/* Panel derecho de formulario */}
        <div className="md:col-span-7 flex flex-col justify-between bg-[var(--editorial-surface)] text-[var(--editorial-ink)]">
          {/* Cabecera compacta móvil */}
          <div className="md:hidden">
            <TricolorHairline />
            <div className="flex justify-center pt-2.5">
              <span className="w-10 h-1 rounded-full bg-[var(--editorial-border)]" aria-hidden="true" />
            </div>
            <div className="px-5 pt-3 pb-3 flex items-center justify-between border-b border-[var(--editorial-border)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={logoSrc}
                  alt={siteConfig.siteName}
                  width={28}
                  height={28}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-contain bg-white p-0.5 border border-[var(--editorial-border)] shrink-0"
                />
                <span className="font-display text-sm font-extrabold uppercase tracking-tight truncate">
                  {siteConfig.siteName}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ventana de acceso"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-8 space-y-5 flex-1">
            {/* Cabecera desktop */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
                  {mode === 'reset' ? 'Recuperación de cuenta' : 'Comunidad lectora'}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-none headline-balance">
                  {modalTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--editorial-muted)] leading-relaxed">
                  {modalSubtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ventana de acceso"
                className="hidden md:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-full text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selector segmentado de 2 modos */}
            {mode !== 'reset' ? (
              <div
                role="tablist"
                aria-label="Modo de acceso"
                className="grid grid-cols-2 p-1 rounded-xl bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border)]"
              >
                {(
                  [
                    ['login', 'Ingresar'],
                    ['register', 'Registrarme'],
                  ] as const
                ).map(([itemMode, label]) => {
                  const active = mode === itemMode;
                  return (
                    <button
                      key={itemMode}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(itemMode)}
                      className={`relative min-h-[40px] rounded-lg font-display text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        active
                          ? 'text-[var(--editorial-ink)]'
                          : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={isDataSaverActive ? undefined : 'auth-segmented-indicator'}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute inset-0 rounded-lg bg-[var(--editorial-surface)] border border-[var(--editorial-border)] shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-primary)] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a iniciar sesión</span>
              </button>
            )}

            {error && <EditorialNotice tone="error">{error}</EditorialNotice>}
            {successMsg && <EditorialNotice tone="success">{successMsg}</EditorialNotice>}

            {/* Google primero en login/registro */}
            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogle}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--editorial-border)] bg-[var(--editorial-paper)] hover:bg-[var(--editorial-surface-subtle)] hover:border-[var(--editorial-ink)]/40 text-[var(--editorial-ink)] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <GoogleMark />
                  <span>Continuar con Google</span>
                </button>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-1 border-t border-[var(--editorial-border)]" />
                  <span className="px-3 text-[11px] font-display font-bold uppercase tracking-widest text-[var(--editorial-muted)]">
                    o con tu correo
                  </span>
                  <div className="flex-1 border-t border-[var(--editorial-border)]" />
                </div>
              </>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.form
                key={mode}
                initial={isDataSaverActive ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isDataSaverActive ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-display-name"
                    className="block font-display text-xs uppercase tracking-wider font-bold mb-1.5 text-[var(--editorial-ink)]"
                  >
                    Nombre visible
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-display-name"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tu nombre completo"
                      className={`${editorialInputClass} pl-10`}
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block font-display text-xs uppercase tracking-wider font-bold mb-1.5 text-[var(--editorial-ink)]"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@correo.org"
                    className={`${editorialInputClass} pl-10`}
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block font-display text-xs uppercase tracking-wider font-bold mb-1.5 text-[var(--editorial-ink)]"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className={`${editorialInputClass} pl-10 pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {mode === 'login' && (
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-display font-semibold text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] hover:underline cursor-pointer transition-colors"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                  )}

                  {mode === 'register' && password.length > 0 && (
                    <div className="mt-2 space-y-1" aria-live="polite">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((level) => (
                          <span
                            key={level}
                            className={`h-1.5 rounded-full transition-colors ${
                              passwordStrength.score >= level
                                ? passwordStrength.barClass
                                : 'bg-[var(--editorial-border)]'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-[11px] font-display font-bold uppercase tracking-wider ${passwordStrength.textClass}`}>
                        {passwordStrength.label}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block font-display text-xs uppercase tracking-wider font-bold mb-1.5 text-[var(--editorial-ink)]"
                  >
                    Confirmar contraseña
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[var(--editorial-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la contraseña"
                      className={`${editorialInputClass} pl-10 pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Ver confirmación'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <EditorialButton
                type="submit"
                loading={busy}
                size="lg"
                className="w-full rounded-xl"
              >
                <span>
                  {busy
                    ? 'Procesando...'
                    : mode === 'login'
                    ? 'Entrar con correo'
                    : mode === 'register'
                    ? 'Crear cuenta de lector'
                    : 'Enviar enlace de recuperación'}
                </span>
              </EditorialButton>
              </motion.form>
            </AnimatePresence>
          </div>

          {/* Pie del modal para red de colaboradores */}
          <div className="px-5 sm:px-8 py-4 border-t border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)]">
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                navigate('/unete');
              }}
              className="w-full py-1 text-xs font-display font-bold uppercase tracking-wider text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>¿Eres medio o periodista? Únete con código de invitación</span>
            </button>
          </div>
        </div>
      </div>
    </EditorialModal>
  );
};
