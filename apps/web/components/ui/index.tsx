'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import {
  AlertTriangle,
  ChevronRight,
  Inbox,
  Loader2,
  Star,
  X,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useId, useRef, useState } from 'react';
import type { AppError } from '@/data';
import { formatMoney, type Money, type StatusMeta, type Tone } from '@/domain';

export const cx = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(' ');

/* Boutons */

type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'teal';

const BUTTON_KINDS: Record<ButtonKind, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  teal: 'bg-teal-700 text-white hover:bg-teal-900',
  secondary: 'border border-border bg-surface text-text hover:bg-surface-muted',
  ghost: 'text-link hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:bg-danger-700',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: ButtonKind;
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
  loading?: boolean;
  href?: string;
  block?: boolean;
}

const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export function Button({
  kind = 'primary',
  size = 'md',
  icon: Icon,
  loading,
  href,
  block,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = cx(
    'inline-flex shrink-0 items-center justify-center rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    BUTTON_KINDS[kind],
    SIZES[size],
    block && 'w-full',
    className,
  );
  const content = (
    <>
      {loading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : Icon ? (
        <Icon className="size-4" aria-hidden />
      ) : null}
      {children}
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className,
  ...rest
}: { icon: LucideIcon; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-10 items-center justify-center rounded-xl text-text-secondary hover:bg-surface-muted hover:text-text',
        className,
      )}
      {...rest}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}

/* Badges */

const TONES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-text-secondary',
  info: 'bg-info-50 text-info-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning',
  danger: 'bg-danger-50 text-danger-700',
  brand: 'bg-teal-50 text-teal-700',
};

export const toneClass = (tone: Tone) => TONES[tone];

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const StatusBadge = ({ meta }: { meta: StatusMeta }) => (
  <Badge tone={meta.tone}>{meta.label}</Badge>
);

export function IconTile({
  icon: Icon,
  tone = 'brand',
  size = 'md',
}: {
  icon: LucideIcon;
  tone?: Tone | 'navy';
  size?: 'sm' | 'md' | 'lg';
}) {
  const box = { sm: 'size-9 rounded-lg', md: 'size-11 rounded-xl', lg: 'size-14 rounded-2xl' }[
    size
  ];
  const color =
    tone === 'navy' ? 'bg-navy-50 text-navy dark:bg-navy-700 dark:text-white' : TONES[tone];
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center', box, color)}>
      <Icon className={size === 'lg' ? 'size-6' : 'size-5'} aria-hidden />
    </span>
  );
}

/* Surfaces */

export function Card({
  children,
  className,
  title,
  action,
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  action?: React.ReactNode;
  padded?: boolean;
}) {
  return (
    <section
      className={cx(
        'rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(11,27,63,0.04)]',
        padded && 'p-5',
        className,
      )}
    >
      {title || action ? (
        <div className={cx('mb-4 flex items-center justify-between gap-3', !padded && 'px-5 pt-5')}>
          {title ? <h2 className="text-base font-semibold">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone | 'navy';
  href?: string;
}) {
  const body = (
    <div className="flex items-start gap-3">
      {icon ? <IconTile icon={icon} tone={tone} /> : null}
      <div className="min-w-0">
        <p className="text-sm text-text-secondary">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight">{value}</p>
        {hint ? <p className="mt-1 text-xs text-text-secondary">{hint}</p> : null}
      </div>
    </div>
  );
  const classes = 'block rounded-2xl border border-border bg-surface p-5';
  return href ? (
    <Link href={href} className={cx(classes, 'hover:border-teal')}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

export function KeyValue({
  label,
  value,
  strong,
}: {
  label: React.ReactNode;
  value: React.ReactNode | Money;
  strong?: boolean;
}) {
  const shown =
    value && typeof value === 'object' && 'amount' in (value as Money)
      ? formatMoney(value as Money)
      : (value as React.ReactNode);
  return (
    <div
      className={cx('flex items-baseline justify-between gap-4 py-1.5', strong && 'font-semibold')}
    >
      <span className={strong ? '' : 'text-text-secondary'}>{label}</span>
      <span className="text-right">{shown}</span>
    </div>
  );
}

export const Divider = () => <hr className="my-3 border-border" />;

export function Notice({
  children,
  tone = 'info',
  icon: Icon,
}: {
  children: React.ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  return (
    <div className={cx('flex gap-3 rounded-xl px-4 py-3 text-sm', TONES[tone])}>
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function ListRow({
  icon,
  tone,
  title,
  subtitle,
  right,
  href,
  onClick,
}: {
  icon?: LucideIcon;
  tone?: Tone | 'navy';
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      {icon ? <IconTile icon={icon} tone={tone} size="sm" /> : null}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        {subtitle ? <p className="truncate text-sm text-text-secondary">{subtitle}</p> : null}
      </div>
      {right}
      {href || onClick ? (
        <ChevronRight className="size-4 shrink-0 text-text-secondary" aria-hidden />
      ) : null}
    </>
  );
  const classes = 'flex w-full items-center gap-3 px-1 py-3 text-left';
  if (href)
    return (
      <Link href={href} className={cx(classes, 'rounded-lg hover:bg-surface-muted')}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button
        type="button"
        onClick={onClick}
        className={cx(classes, 'rounded-lg hover:bg-surface-muted')}
      >
        {body}
      </button>
    );
  return <div className={classes}>{body}</div>;
}

/* Champs */

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  children: (id: string, describedBy?: string) => React.ReactNode;
  className?: string;
}

function FieldShell({ label, error, hint, children, className }: FieldShellProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-text-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const INPUT =
  'w-full rounded-xl border bg-surface px-3.5 text-sm text-text placeholder:text-text-secondary/70 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 disabled:opacity-60';

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  onChange?: (event: { target: { value: string } }) => void;
};

export function Field({ label, error, hint, className, ...rest }: InputProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} className={className}>
      {(id, describedBy) => (
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cx(INPUT, 'h-11', error ? 'border-danger' : 'border-border')}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

type TextAreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & {
  label: string;
  error?: string;
  hint?: React.ReactNode;
  onChange?: (event: { target: { value: string } }) => void;
};

export function TextArea({ label, error, hint, className, rows = 4, ...rest }: TextAreaProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} className={className}>
      {(id, describedBy) => (
        <textarea
          id={id}
          rows={rows}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={cx(INPUT, 'py-2.5', error ? 'border-danger' : 'border-border')}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export function Select<V extends string>({
  label,
  value,
  onChange,
  options,
  error,
  hint,
  className,
  placeholder,
}: {
  label: string;
  value: V | '';
  onChange: (value: V) => void;
  options: { value: V; label: string; disabled?: boolean }[];
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  placeholder?: string;
}) {
  return (
    <FieldShell label={label} error={error} hint={hint} className={className}>
      {(id, describedBy) => (
        <select
          id={id}
          value={value}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value as V)}
          className={cx(INPUT, 'h-11', error ? 'border-danger' : 'border-border')}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
  error,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-teal-700"
        />
        <span>{children}</span>
      </label>
      {error ? <p className="mt-1 text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={cx(
        'flex items-center justify-between gap-4 py-2',
        disabled ? 'opacity-60' : 'cursor-pointer',
      )}
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description ? (
          <span className="block text-sm text-text-secondary">{description}</span>
        ) : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cx(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-teal',
          checked ? 'bg-teal-700' : 'bg-line dark:bg-navy-700',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </span>
    </label>
  );
}

/** Choix exclusif sous forme de pastilles (filtres, onglets courts). */
export function Chips<V extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: V;
  onChange: (value: V) => void;
  options: { value: V; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-9 rounded-full border px-3.5 text-sm font-medium transition-colors',
            value === o.value
              ? 'border-navy bg-navy text-white dark:border-primary dark:bg-primary'
              : 'border-border bg-surface text-text hover:bg-surface-muted',
          )}
        >
          {o.label}
          {o.count !== undefined ? <span className="ml-1.5 opacity-70">{o.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Tabs<V extends string>({
  value,
  onChange,
  tabs,
}: {
  value: V;
  onChange: (value: V) => void;
  tabs: { value: V; label: string; count?: number }[];
}) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium',
            value === t.value
              ? 'border-teal-700 text-text'
              : 'border-transparent text-text-secondary hover:text-text',
          )}
        >
          {t.label}
          {t.count ? (
            <span className="ml-2 rounded-full bg-surface-muted px-2 py-0.5 text-xs">
              {t.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  max,
  onChange,
  label,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-xl border border-border">
      <button
        type="button"
        aria-label={`Retirer un ${label}`}
        className="size-9 text-lg hover:bg-surface-muted"
        onClick={() => onChange(value - 1)}
      >
        -
      </button>
      <span className="w-8 text-center text-sm font-medium" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Ajouter un ${label}`}
        className="size-9 text-lg hover:bg-surface-muted disabled:opacity-40"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}

/* États */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-xl bg-surface-muted', className)} aria-hidden />;
}

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  text,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <IconTile icon={Icon} tone="navy" size="lg" />
      <p className="text-base font-semibold">{title}</p>
      {text ? <p className="max-w-md text-sm text-text-secondary">{text}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error?: AppError | null; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <IconTile icon={AlertTriangle} tone="danger" size="lg" />
      <p className="text-base font-semibold">Le chargement a échoué</p>
      <p className="max-w-md text-sm text-text-secondary">
        {error?.message ?? 'Une erreur est survenue.'}
      </p>
      {onRetry ? (
        <Button kind="secondary" onClick={onRetry}>
          Réessayer
        </Button>
      ) : null}
    </div>
  );
}

/** Affiche chargement, erreur ou contenu d'une requête (guide du projet, section F.6). */
export function Async<T>({
  query,
  rows = 3,
  children,
  loading,
}: {
  query: UseQueryResult<T, AppError>;
  rows?: number;
  children: (data: T) => React.ReactNode;
  loading?: React.ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <>{loading ?? <LoadingRows rows={rows} />}</>;
}

/* En-tête de page */

export function PageHeader({
  title,
  subtitle,
  actions,
  crumbs,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  crumbs?: { label: string; href?: string }[];
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <title>{`${title} - Kabi Delivery`}</title>
      <div className="min-w-0">
        {crumbs?.length ? (
          <nav
            aria-label="Fil d'Ariane"
            className="mb-2 flex flex-wrap items-center gap-1 text-sm text-text-secondary"
          >
            {crumbs.map((c, i) => (
              <React.Fragment key={c.label}>
                {i > 0 ? <ChevronRight className="size-3.5" aria-hidden /> : null}
                {c.href ? (
                  <Link href={c.href} className="hover:text-text hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-text-secondary">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

/* Fenêtres */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      className={cx(
        'm-auto w-[calc(100%-2rem)] rounded-2xl border border-border bg-surface p-0 text-text backdrop:bg-navy-900/50',
        wide ? 'max-w-3xl' : 'max-w-lg',
      )}
    >
      {open ? (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <IconButton icon={X} label="Fermer" onClick={onClose} />
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer ? (
            <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">
              {footer}
            </div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

/** Confirmation d'une action sensible, avec motif obligatoire si demandé (guide du projet, section F.3). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  text,
  confirmLabel,
  danger,
  reasonLabel,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  title: string;
  text?: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  reasonLabel?: string;
  loading?: boolean;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const close = () => {
    setReason('');
    setError(undefined);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      footer={
        <>
          <Button kind="secondary" onClick={close}>
            Annuler
          </Button>
          <Button
            kind={danger ? 'danger' : 'primary'}
            loading={loading}
            onClick={() => {
              if (reasonLabel && reason.trim().length < 3) {
                setError('Indiquez un motif.');
                return;
              }
              onConfirm(reason.trim());
              setReason('');
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {text ? <div className="mb-4 text-sm text-text-secondary">{text}</div> : null}
      {reasonLabel ? (
        <TextArea
          label={reasonLabel}
          value={reason}
          rows={3}
          error={error}
          onChange={(e) => {
            setReason(e.target.value);
            setError(undefined);
          }}
        />
      ) : null}
    </Modal>
  );
}

/** Mention des comportements simulés (guide du projet, section G.8). */
export function SimulationNote({ children }: { children?: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs text-text-secondary">
      <span className="rounded-full bg-warning-50 px-2 py-0.5 font-medium text-warning">
        Simulation
      </span>
      {children ?? 'Données de démonstration, aucun serveur connecté.'}
    </p>
  );
}

export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cx('inline-flex text-warning', size === 'md' ? 'text-lg' : 'text-sm')}
      role="img"
      aria-label={`${value.toFixed(1)} sur 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={cx(
            size === 'md' ? 'size-5' : 'size-4',
            n <= Math.round(value) ? 'fill-warning' : 'opacity-25',
          )}
        />
      ))}
    </span>
  );
}

export function Timeline({
  steps,
}: {
  steps: { label: string; at?: string; done: boolean; current?: boolean }[];
}) {
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
          {i < steps.length - 1 ? (
            <span
              aria-hidden
              className={cx(
                'absolute left-[9px] top-5 h-full w-0.5',
                s.done ? 'bg-teal' : 'bg-border',
              )}
            />
          ) : null}
          <span
            aria-hidden
            className={cx(
              'relative z-10 mt-0.5 size-5 shrink-0 rounded-full border-2',
              s.done
                ? 'border-teal bg-teal'
                : s.current
                  ? 'border-teal bg-surface'
                  : 'border-border bg-surface',
            )}
          />
          <div className="min-w-0">
            <p
              className={cx('text-sm', s.done || s.current ? 'font-medium' : 'text-text-secondary')}
            >
              {s.label}
            </p>
            {s.at ? <p className="text-xs text-text-secondary">{s.at}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
