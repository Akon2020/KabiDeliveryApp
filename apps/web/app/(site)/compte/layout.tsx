'use client';

import {
  Bell,
  CalendarDays,
  Heart,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Receipt,
  Settings,
  UserRound,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Guard } from '@/components/layout/Guard';
import { cx } from '@/components/ui';
import { initials } from '@/lib/format';
import { useData, useLogout, useUser } from '@/lib/providers';

const NAV = [
  { href: '/compte', label: 'Tableau de bord', icon: LayoutDashboard, exact: true },
  { href: '/compte/commandes', label: 'Commandes et trajets', icon: Receipt },
  { href: '/compte/reservations', label: 'Réservations et devis', icon: CalendarDays },
  { href: '/compte/activite', label: 'Activité et exports', icon: History },
  { href: '/compte/messages', label: 'Messages', icon: MessageSquare },
  { href: '/compte/notifications', label: 'Notifications', icon: Bell },
  { href: '/compte/favoris', label: 'Favoris', icon: Heart },
  { href: '/compte/adresses', label: 'Adresses', icon: MapPin },
  { href: '/compte/paiements', label: 'Moyens de paiement', icon: Wallet },
  { href: '/compte/profil', label: 'Profil et sécurité', icon: UserRound },
  { href: '/compte/preferences', label: 'Préférences', icon: Settings },
];

function Sidebar() {
  const user = useUser();
  const pathname = usePathname();
  const logout = useLogout('/');
  const unread = useData(['notifications'], (s) => s.notifications.listMine({ pageSize: 100 }));
  const count = unread.data?.results.filter((n) => !n.readAt).length ?? 0;
  return (
    <aside className="no-print min-w-0 rounded-2xl border border-border bg-surface p-3 lg:sticky lg:top-24 lg:self-start">
      <div className="flex items-center gap-3 px-2 py-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
          {initials(`${user.firstName} ${user.lastName}`)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-xs text-text-secondary">Compte client</p>
        </div>
      </div>
      <nav aria-label="Mon compte" className="mt-2 flex gap-1 overflow-x-auto lg:flex-col">
        {NAV.map((n) => {
          const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium',
                active ? 'bg-navy text-white dark:bg-primary' : 'hover:bg-surface-muted',
              )}
            >
              <n.icon className="size-4" aria-hidden />
              <span className="flex-1 whitespace-nowrap">{n.label}</span>
              {n.href === '/compte/notifications' && count ? (
                <span className="rounded-full bg-teal-700 px-2 text-xs text-white">{count}</span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => logout.mutate(undefined)}
          className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-muted"
        >
          <LogOut className="size-4" aria-hidden />
          Se déconnecter
        </button>
      </nav>
    </aside>
  );
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard allow={(u) => u.role === 'client'}>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 md:px-6 lg:grid-cols-[260px_1fr]">
        <Sidebar />
        <div className="min-w-0">{children}</div>
      </div>
    </Guard>
  );
}
