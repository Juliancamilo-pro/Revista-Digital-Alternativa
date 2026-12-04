import React, { useEffect, useRef } from 'react';
import { Loader2, X } from 'lucide-react';

export const EDITORIAL_CONTAINER_CLASS =
  'w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8';

export interface EditorialContainerProps {
  as?: 'main' | 'section' | 'div';
  children: React.ReactNode;
  className?: string;
}

export const EditorialContainer: React.FC<EditorialContainerProps> = ({
  as: Tag = 'div',
  children,
  className = '',
}) => <Tag className={`${EDITORIAL_CONTAINER_CLASS} ${className}`}>{children}</Tag>;

export interface EditorialButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'ink' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const EditorialButton: React.FC<EditorialButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'px-3.5 py-1.5 text-[11px] min-h-[36px]'
      : size === 'lg'
      ? 'px-6 py-3 text-xs min-h-[48px]'
      : 'px-4.5 py-2 text-xs min-h-[42px]';

  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--editorial-primary)] hover:bg-[var(--editorial-accent)] active:scale-[0.99] text-white shadow-xs'
      : variant === 'ink'
      ? 'bg-[var(--editorial-ink)] text-[var(--editorial-paper)] hover:opacity-90 active:scale-[0.99] shadow-xs'
      : variant === 'secondary'
      ? 'bg-[var(--editorial-surface)] text-[var(--editorial-ink)] border border-[var(--editorial-border)] hover:border-[var(--editorial-primary)] hover:text-[var(--editorial-primary)] active:scale-[0.99]'
      : variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white shadow-xs'
      : 'text-[var(--editorial-ink)] hover:bg-[var(--editorial-surface-subtle)] active:scale-[0.99]';

  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-display font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-primary)] ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
};

export interface FilterChipProps {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}

export const FilterChip: React.FC<FilterChipProps> = ({
  active = false,
  onClick,
  children,
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-full text-xs font-display font-bold uppercase tracking-wider border transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--editorial-primary)] ${
      active
        ? 'bg-[var(--editorial-primary)] text-white border-[var(--editorial-primary)] shadow-xs'
        : 'bg-[var(--editorial-surface)] text-[var(--editorial-ink)] border-[var(--editorial-border)] hover:border-[var(--editorial-ink)]'
    } ${className}`}
  >
    {children}
  </button>
);

export interface SectionHeaderProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  ornament?: React.ReactNode;
  centered?: boolean;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  kicker,
  title,
  subtitle,
  action,
  ornament,
  centered = false,
  className = '',
}) => (
  <div
    className={`border-b border-[var(--editorial-border)] pb-4 ${
      centered
        ? 'flex flex-col items-center text-center gap-3'
        : 'flex flex-col sm:flex-row sm:items-end justify-between gap-3'
    } ${className}`}
  >
    <div className={`space-y-1.5 min-w-0 ${centered ? 'max-w-2xl mx-auto' : ''}`}>
      {kicker && (
        <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
          {kicker}
        </p>
      )}
      <h2
        className={`font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-[1.06] headline-balance flex items-center gap-2.5 text-[var(--editorial-ink)] ${
          centered ? 'justify-center' : ''
        }`}
      >
        {ornament}
        <span>{title}</span>
      </h2>
      {subtitle && (
        <p
          className={`text-sm text-[var(--editorial-muted)] max-w-[62ch] leading-relaxed ${
            centered ? 'mx-auto' : ''
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export interface EditorialNoticeProps {
  tone?: 'info' | 'success' | 'warning' | 'error';
  children: React.ReactNode;
  className?: string;
}

export const EditorialNotice: React.FC<EditorialNoticeProps> = ({
  tone = 'info',
  children,
  className = '',
}) => {
  const toneClass =
    tone === 'success'
      ? 'border-emerald-600/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
      : tone === 'warning'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
      : tone === 'error'
      ? 'border-red-600/40 bg-red-500/10 text-red-900 dark:text-red-200'
      : 'border-[var(--editorial-border)] bg-[var(--editorial-surface-subtle)] text-[var(--editorial-ink)]';

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${toneClass} ${className}`}
    >
      {children}
    </div>
  );
};

export interface EmptyStateProps {
  icon?: React.ReactNode;
  illustration?: React.ReactNode;
  kicker?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  illustration,
  kicker,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-surface)] px-6 py-12 sm:py-14 text-center flex flex-col items-center justify-center gap-3 shadow-xs ${className}`}
  >
    {illustration ? (
      <div className="mb-1">{illustration}</div>
    ) : icon ? (
      <div className="w-12 h-12 rounded-2xl bg-[var(--editorial-primary)]/10 text-[var(--editorial-primary)] flex items-center justify-center">
        {icon}
      </div>
    ) : null}
    {kicker && (
      <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--editorial-primary)]">
        {kicker}
      </p>
    )}
    <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-tight headline-balance text-[var(--editorial-ink)]">
      {title}
    </h3>
    <p className="text-sm text-[var(--editorial-muted)] max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="pt-2 flex flex-wrap justify-center gap-2.5">{action}</div>}
  </div>
);

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');
  return Array.from(container.querySelectorAll<HTMLElement>(selectors)).filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0
  );
}

export interface EditorialModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  maxWidthClass?: string;
  mobileBottomSheet?: boolean;
  hideHeader?: boolean;
  panelClassName?: string;
  children: React.ReactNode;
}

export const EditorialModal: React.FC<EditorialModalProps> = ({
  open,
  onClose,
  title,
  kicker,
  maxWidthClass = 'max-w-lg',
  mobileBottomSheet = false,
  hideHeader = false,
  panelClassName = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panel.focus();
      }
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/70 backdrop-blur-xs overflow-y-auto ${
        mobileBottomSheet
          ? 'items-end md:items-center p-0 md:p-4'
          : 'items-center p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`w-full ${maxWidthClass} overflow-y-auto border border-[var(--editorial-border)] bg-[var(--editorial-surface)] text-[var(--editorial-ink)] shadow-2xl focus:outline-none ${
          mobileBottomSheet
            ? 'max-h-[94dvh] md:max-h-[90vh] rounded-t-3xl md:rounded-3xl'
            : 'max-h-[90vh] rounded-2xl'
        } ${hideHeader ? 'p-0' : 'p-6 space-y-4'} ${panelClassName}`}
      >
        {!hideHeader && (
          <div className="flex items-start justify-between gap-4 border-b border-[var(--editorial-border)] pb-3">
            <div className="min-w-0">
              {kicker && (
                <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[var(--editorial-primary)]">
                  {kicker}
                </p>
              )}
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight mt-0.5">
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Cerrar ${title}`}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-[var(--editorial-surface-subtle)] cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export interface EditorialStatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  accent?: boolean;
}

export const EditorialStatCard: React.FC<EditorialStatCardProps> = ({
  label,
  value,
  hint,
  icon,
  accent = false,
}) => (
  <div
    className={`rounded-2xl border p-4 sm:p-5 space-y-1.5 transition-colors ${
      accent
        ? 'border-[var(--editorial-primary)]/40 bg-[var(--editorial-primary)]/[0.06]'
        : 'border-[var(--editorial-border)] bg-[var(--editorial-surface)]'
    }`}
  >
    <div className="flex items-center justify-between gap-2">
      <p className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--editorial-muted)]">
        {label}
      </p>
      {icon && <span className="text-[var(--editorial-primary)]">{icon}</span>}
    </div>
    <p className="font-tabular text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--editorial-ink)]">
      {value}
    </p>
    {hint && <p className="text-[11px] text-[var(--editorial-muted)]">{hint}</p>}
  </div>
);

export const editorialInputClass =
  'w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[var(--editorial-paper)] text-[var(--editorial-ink)] border border-[var(--editorial-border)] text-sm placeholder:text-[var(--editorial-muted)]/75 focus:outline-none focus:border-[var(--editorial-primary)] focus:ring-2 focus:ring-[var(--editorial-primary)]/15 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
