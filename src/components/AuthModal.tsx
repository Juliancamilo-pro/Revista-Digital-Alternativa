import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useDataSaver } from '../context/DataSaverContext';
import { useSite } from '../context/SiteContext';
import { BrandMark } from './BrandMark';
import { EDITORIAL_EASE } from './ui/EditorialMotion';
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
      label: 'Seguridad débil',
      barClass: 'bg-red-600',
      textClass: 'text-red-700 dark:text-red-400',
    };
  }
  if (clamped === 2) {
    return {
      score: 2,
      label: 'Seguridad media',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  if (clamped === 3) {
    return {
      score: 3,
      label: 'Seguridad fuerte',
      barClass: 'bg-emerald-600',
      textClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  return {
    score: 4,
    label: 'Seguridad excelente',
    barClass: 'bg-emerald-600',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  };
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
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
      ? 'Bienvenido de nuevo'
      : mode === 'register'
      ? 'Únete a la comunidad'
      : 'Recupera tu acceso';

  const modalSubtitle =
    mode === 'login'
      ? 'Accede a tu biblioteca, historial y conversación editorial.'
      : mode === 'register'
      ? 'Crea tu cuenta gratuita para guardar investigaciones y participar.'
      : 'Te enviaremos un enlace seguro a tu correo registrado.';

  return (
    <EditorialModal
      open={authModalOpen}
      onClose={handleClose}
      title={modalTitle}
      maxWidthClass="max-w-[880px]"
      mobileBottomSheet
      hideHeader
      panelClassName="overflow-hidden rounded-t-2xl md:rounded-2xl border-[var(--editorial-border)]"
    >
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Panel izquierdo minimalista (solo escritorio) */}
        <aside className="hidden md:flex md:col-span-5 flex-col justify-between bg-[#0C0C0E] text-[#F5F2EC] p-9 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] flex"
          >
            <span className="flex-1 bg-[#EAB308]" />
            <span className="w-1/4 bg-[#003893]" />
            <span className="w-1/4 bg-[#C81E1E]" />
          </div>

          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <BrandMark size={40} rounded="md" title={siteConfig.siteName} />
              <div className="min-w-0">
                <p className="font-display text-[17px] font-extrabold uppercase tracking-tight leading-none text-white truncate">
                  {siteConfig.siteName}
                </p>
                <p className="mt-1 text-[11px] font-display tracking-[0.12em] uppercase text-neutral-400">
                  Flandes, Tolima
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-editorial text-[28px] font-normal tracking-[-0.02em] leading-[1.18] text-white headline-balance">
                La otra versión, contada con pruebas.
              </h2>
              <p className="font-editorial text-[14px] text-neutral-400 leading-relaxed">
                Periodismo independiente sin pauta corporativa ni algoritmos ocultos.
              </p>
            </div>
          </div>

          <div className="space-y-5 pt-8 border-t border-white/10">
            <dl className="space-y-3 text-[13px] font-editorial">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-neutral-500">Archivo</dt>
                <dd className="text-neutral-200 text-right">Lecturas guardadas entre dispositivos</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-neutral-500">Debate</dt>
                <dd className="text-neutral-200 text-right">Comentarios con identidad verificada</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-neutral-500">Privacidad</dt>
                <dd className="text-neutral-200 text-right">Ley 1581 de 2012 · Colombia</dd>
              </div>
            </dl>
          </div>
        </aside>

        {/* Panel derecho minimalista y aireado */}
        <div className="md:col-span-7 flex flex-col justify-between bg-[var(--editorial-surface)] text-[var(--editorial-ink)]">
          {/* Cabecera compacta móvil */}
          <div className="md:hidden">
            <div className="flex justify-center pt-2.5">
              <span className="w-9 h-1 rounded-full bg-[var(--editorial-border-strong)]" aria-hidden="true" />
            </div>
            <div className="px-6 pt-3 pb-3 flex items-center justify-between border-b border-[var(--editorial-border)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandMark size={28} rounded="sm" title={siteConfig.siteName} />
                <span className="font-display text-sm font-extrabold uppercase tracking-tight truncate">
                  {siteConfig.siteName}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ventana de acceso"
                className="w-9 h-9 -mr-1.5 flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-10 space-y-6 flex-1">
            {/* Título + cerrar */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.02em] leading-tight text-[var(--editorial-ink)]">
                  {modalTitle}
                </h3>
                <p className="text-[13.5px] text-[var(--editorial-muted)] leading-relaxed">
                  {modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar ventana de acceso"
                className="hidden md:flex w-9 h-9 items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selector minimalista con indicador animado */}
            {mode !== 'reset' ? (
              <div
                role="tablist"
                aria-label="Modo de acceso"
                className="grid grid-cols-2 p-1 rounded-xl bg-[var(--editorial-surface-subtle)] border border-[var(--editorial-border)]"
              >
                {(
                  [
                    ['login', 'Ingresar'],
                    ['register', 'Crear cuenta'],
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
                      className={`relative h-9 rounded-lg font-display text-[13px] font-semibold tracking-[0.02em] cursor-pointer transition-colors ${
                        active
                          ? 'text-[var(--editorial-ink)]'
                          : 'text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={isDataSaverActive ? undefined : 'auth-segmented-indicator'}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute inset-0 rounded-lg bg-[var(--editorial-surface)] border border-[var(--editorial-border)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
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
                className="inline-flex items-center gap-1.5 text-[13px] font-display font-semibold text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a iniciar sesión</span>
              </button>
            )}

            {error && <EditorialNotice tone="error">{error}</EditorialNotice>}
            {successMsg && <EditorialNotice tone="success">{successMsg}</EditorialNotice>}

            {/* Botón Google minimalista y limpio */}
            {mode !== 'reset' && (
              <div className="space-y-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogle}
                  className="w-full h-11 px-4 rounded-xl border border-[var(--editorial-border-strong)] bg-[var(--editorial-surface)] hover:bg-[var(--editorial-surface-subtle)] hover:border-[var(--editorial-ink)]/40 text-[var(--editorial-ink)] text-[13.5px] font-medium flex items-center justify-center gap-2.5 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <GoogleMark />
                  <span>Continuar con Google</span>
                </button>

                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-[var(--editorial-border)]" />
                  <span className="px-3 text-[12px] text-[var(--editorial-muted)]">
                    o con tu correo
                  </span>
                  <div className="flex-1 border-t border-[var(--editorial-border)]" />
                </div>
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.form
                key={mode}
                initial={isDataSaverActive ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isDataSaverActive ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-display-name"
                      className="block text-[12.5px] font-medium text-[var(--editorial-ink)]"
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
                        placeholder="Tu nombre"
                        className={`${editorialInputClass} h-11 rounded-xl pl-10`}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-[12.5px] font-medium text-[var(--editorial-ink)]"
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
                      placeholder="nombre@correo.com"
                      className={`${editorialInputClass} h-11 rounded-xl pl-10`}
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="auth-password"
                        className="block text-[12.5px] font-medium text-[var(--editorial-ink)]"
                      >
                        Contraseña
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-[12px] text-[var(--editorial-muted)] hover:text-[var(--editorial-primary)] cursor-pointer transition-colors"
                        >
                          ¿La olvidaste?
                        </button>
                      )}
                    </div>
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
                        className={`${editorialInputClass} h-11 rounded-xl pl-10 pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {mode === 'register' && password.length > 0 && (
                      <div className="pt-1 space-y-1.5" aria-live="polite">
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 2, 3, 4].map((level) => (
                            <span
                              key={level}
                              className={`h-1 rounded-full transition-colors ${
                                passwordStrength.score >= level
                                  ? passwordStrength.barClass
                                  : 'bg-[var(--editorial-border)]'
                              }`}
                            />
                          ))}
                        </div>
                        <p className={`text-[11.5px] font-medium ${passwordStrength.textClass}`}>
                          {passwordStrength.label}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-[12.5px] font-medium text-[var(--editorial-ink)]"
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
                        className={`${editorialInputClass} h-11 rounded-xl pl-10 pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Ver confirmación'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-[var(--editorial-muted)] hover:text-[var(--editorial-ink)] cursor-pointer transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <EditorialButton
                  type="submit"
                  loading={busy}
                  variant="ink"
                  size="lg"
                  className="w-full h-11 rounded-xl text-[13.5px] tracking-[0.02em] mt-1"
                >
                  <span>
                    {busy
                      ? 'Procesando...'
                      : mode === 'login'
                      ? 'Ingresar'
                      : mode === 'register'
                      ? 'Crear cuenta'
                      : 'Enviar enlace de recuperación'}
                  </span>
                  {!busy && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </EditorialButton>
              </motion.form>
            </AnimatePresence>
          </div>

          {/* Pie minimalista para colaboradores */}
          <div className="px-6 sm:px-10 py-4 border-t border-[var(--editorial-border)] flex items-center justify-between gap-3 text-[12px] text-[var(--editorial-muted)]">
            <span className="truncate">¿Eres periodista o medio independiente?</span>
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                navigate('/unete');
              }}
              className="inline-flex items-center gap-1 font-medium text-[var(--editorial-ink)] hover:text-[var(--editorial-primary)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unirme</span>
            </button>
          </div>
        </div>
      </div>
    </EditorialModal>
  );
};
