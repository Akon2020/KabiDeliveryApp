'use client';

import { Menu, ShoppingBag, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
import { Badge, Button, cx } from '@/components/ui';
import { cartCount, useCart } from '@/lib/cart';
import { useApp } from '@/lib/providers';
import { homeOf } from '@/lib/routes';
import { Logo } from './Logo';

const NAV = [
  { href: '/commerces', label: 'Commander' },
  { href: '/course', label: 'Trajets' },
  { href: '/colis', label: 'Colis' },
  { href: '/prestataires', label: 'Services' },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();
  const { items } = useCart();
  const count = cartCount(items);
  // Le menu se referme de lui-même quand la page change.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const setOpen = (value: boolean | ((o: boolean) => boolean)) =>
    setOpenedAt((typeof value === 'function' ? value(open) : value) ? pathname : null);
  const space = user ? homeOf(user) : '/connexion';

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>
      <header className="no-print sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 md:px-6">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  'rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted',
                  pathname.startsWith(n.href) && 'text-link',
                )}
              >
                {n.label}
              </Link>
            ))}
            <Link
              href="/devenir-partenaire"
              className="rounded-lg px-3 py-2 text-sm font-medium text-link hover:bg-surface-muted"
            >
              Devenir partenaire
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/panier"
              className="relative inline-flex size-10 items-center justify-center rounded-xl hover:bg-surface-muted"
              aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}
            >
              <ShoppingBag className="size-5" aria-hidden />
              {count ? (
                <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-teal-700 text-[11px] font-semibold text-white">
                  {count}
                </span>
              ) : null}
            </Link>
            <span className="hidden sm:block">
              {user ? (
                <Button href={space} kind="secondary" icon={UserRound}>
                  {user.role === 'admin' ? 'Administration' : user.firstName}
                </Button>
              ) : (
                <Button href="/connexion" kind="secondary">
                  Se connecter
                </Button>
              )}
            </span>
            <span className="hidden md:block">
              <Button href="/commerces">Commander</Button>
            </span>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-surface-muted lg:hidden"
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? (
                <X className="size-5" aria-hidden />
              ) : (
                <Menu className="size-5" aria-hidden />
              )}
            </button>
          </div>
        </div>
        {open ? (
          <nav
            id="menu-mobile"
            aria-label="Menu"
            className="border-t border-border px-4 pb-4 lg:hidden"
          >
            {[
              ...NAV,
              { href: '/devenir-partenaire', label: 'Devenir partenaire' },
              { href: space, label: user ? 'Mon espace' : 'Se connecter' },
            ].map((n) => (
              <Link
                key={n.href + n.label}
                href={n.href}
                className="block rounded-lg px-2 py-3 font-medium hover:bg-surface-muted"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}

function PublicFooter() {
  const columns = [
    {
      title: 'Kabi',
      links: [
        { href: '/aide', label: 'Aide et contact' },
        { href: '/commerces', label: 'Villes desservies' },
      ],
    },
    {
      title: 'Services',
      links: [
        { href: '/commerces', label: 'Commander' },
        { href: '/course', label: 'Trajets' },
        { href: '/colis', label: 'Colis' },
        { href: '/prestataires', label: 'Prestataires' },
      ],
    },
    {
      title: 'Partenaires',
      links: [
        { href: '/devenir-partenaire', label: 'Devenir partenaire' },
        { href: '/partenaire', label: 'Espace partenaire' },
        { href: '/conditions', label: 'Conditions de partenariat' },
      ],
    },
    {
      title: 'Aide',
      links: [
        { href: '/aide', label: "Centre d'aide" },
        { href: '/confidentialite', label: 'Confidentialité' },
        { href: '/admin/connexion', label: 'Accès équipe' },
      ],
    },
  ];
  return (
    <footer className="no-print mt-16 border-t border-border bg-surface">
      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-8 px-4 py-10 md:grid-cols-5 md:px-6">
        <div className="md:col-span-1">
          <Logo />
          <p className="mt-3 text-sm text-text-secondary">
            Transport, colis, commerces et services à Kinshasa, Goma, Bukavu et Bunia.
          </p>
          <p className="mt-3 flex flex-wrap gap-2">
            <Badge>Application Android : bientôt disponible</Badge>
          </p>
        </div>
        {columns.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold">{c.title}</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-text-secondary">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="hover:text-text hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-border px-4 py-5 text-xs text-text-secondary sm:flex-row sm:justify-between md:px-6">
        <span>Kabi Delivery, 2026. Version de démonstration, données fictives.</span>
        <span>Paiement mobile money ou espèces</span>
      </div>
    </footer>
  );
}
