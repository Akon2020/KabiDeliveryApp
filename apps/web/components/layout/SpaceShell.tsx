'use client';

import { LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
import { cx } from '@/components/ui';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  /** Correspondance exacte du chemin (page d'accueil d'un espace). */
  exact?: boolean;
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

/**
 * Gabarit des espaces de gestion : barre latérale (repliée en tiroir sur mobile) et contenu.
 * "light" pour le client et le partenaire, "dark" pour l'administration.
 */
export function SpaceShell({
  variant,
  brand,
  identity,
  groups,
  footer,
  onLogout,
  children,
}: {
  variant: 'light' | 'dark';
  brand: React.ReactNode;
  identity?: React.ReactNode;
  groups: NavGroup[];
  footer?: React.ReactNode;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Le menu se referme de lui-même quand la page change.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const setOpen = (value: boolean | ((o: boolean) => boolean)) =>
    setOpenedAt((typeof value === 'function' ? value(open) : value) ? pathname : null);
  const dark = variant === 'dark';
  const isActive = (item: NavItem) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const sidebar = (
    <div
      className={cx(
        'flex h-full flex-col gap-4 overflow-y-auto rounded-3xl p-4',
        dark ? 'bg-navy-900 text-white' : 'border border-border bg-surface',
      )}
    >
      <div className={cx('rounded-2xl px-3 py-2.5', dark && 'bg-white text-navy')}>{brand}</div>
      {identity}
      <nav aria-label="Navigation de l'espace" className="flex flex-col gap-4">
        {groups.map((g, i) => (
          <div key={g.title ?? i}>
            {g.title ? (
              <p
                className={cx(
                  'mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider',
                  dark ? 'text-white/50' : 'text-text-secondary',
                )}
              >
                {g.title}
              </p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {g.items.map((item) => {
                const active = isActive(item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium',
                        dark
                          ? active
                            ? 'bg-white text-navy'
                            : 'text-white/85 hover:bg-white/10'
                          : active
                            ? 'bg-navy text-white dark:bg-primary'
                            : 'text-text hover:bg-surface-muted',
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        {footer}
        <button
          type="button"
          onClick={onLogout}
          className={cx(
            'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium',
            dark ? 'text-white/85 hover:bg-white/10' : 'text-text-secondary hover:bg-surface-muted',
          )}
        >
          <LogOut className="size-4" aria-hidden />
          Se déconnecter
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex lg:gap-6 lg:p-4">
      <div className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        {brand}
        <button
          type="button"
          aria-label="Ouvrir le menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-surface-muted"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>
      <aside className="no-print sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 lg:block">
        {sidebar}
      </aside>
      {open ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <button
            type="button"
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-navy-900/50"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] p-2">
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setOpen(false)}
              className="absolute -right-11 top-3 inline-flex size-9 items-center justify-center rounded-full bg-surface"
            >
              <X className="size-4" aria-hidden />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}
      <main id="contenu" className="min-w-0 flex-1 px-4 py-6 lg:px-2 lg:py-4">
        {children}
      </main>
    </div>
  );
}
