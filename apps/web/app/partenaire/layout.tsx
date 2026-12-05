'use client';

import {
  Bell,
  Bike,
  CalendarDays,
  Car,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  Megaphone,
  Settings,
  Star,
  Store,
  Wallet,
  Wrench,
} from 'lucide-react';
import { Guard } from '@/components/layout/Guard';
import { Logo } from '@/components/layout/Logo';
import { SpaceShell, type NavGroup } from '@/components/layout/SpaceShell';
import { Badge } from '@/components/ui';
import { ACTIVITIES, PARTNER_STATUS, type PartnerFamily } from '@/domain';
import { initials, placeOf } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useData, useLogout } from '@/lib/providers';

const REQUESTS: Record<PartnerFamily, { label: string; icon: typeof Store }> = {
  commerce: { label: 'Commandes', icon: ClipboardList },
  services: { label: 'Réservations et devis', icon: CalendarDays },
  transport: { label: 'Courses', icon: Car },
  delivery: { label: 'Livraisons', icon: Bike },
};

function Shell({ children }: { children: React.ReactNode }) {
  const { partner, activity, family, approved } = usePartner();
  const logout = useLogout('/');
  const open = useData(
    ['partner-open', partner?.id],
    (s) => s.orders.listForPartner(partner!.id, { status: 'pending', pageSize: 50 }),
    !!partner && family === 'commerce',
  );
  const unread = useData(['notifications'], (s) => s.notifications.listMine({ pageSize: 100 }));
  const R = REQUESTS[family];
  const activity_: NavGroup = {
    title: 'Activité',
    items: [
      { href: '/partenaire', label: 'Tableau de bord', icon: LayoutDashboard, exact: true },
      ...(approved
        ? [
            { href: '/partenaire/demandes', label: R.label, icon: R.icon, badge: open.data?.count },
            ...(family === 'commerce'
              ? [{ href: '/partenaire/catalogue', label: 'Catalogue et stock', icon: LayoutGrid }]
              : []),
            ...(family === 'services'
              ? [{ href: '/partenaire/prestations', label: 'Prestations', icon: Wrench }]
              : []),
            ...(family === 'transport'
              ? [{ href: '/partenaire/vehicules', label: 'Véhicules', icon: Car }]
              : []),
            ...(family === 'commerce' || family === 'services'
              ? [{ href: '/partenaire/vitrine', label: 'Vitrine en ligne', icon: Store }]
              : []),
            ...(family === 'commerce'
              ? [{ href: '/partenaire/promotions', label: 'Promotions', icon: Megaphone }]
              : []),
            { href: '/partenaire/avis', label: 'Avis clients', icon: Star },
            { href: '/partenaire/messages', label: 'Messages', icon: MessageSquare },
          ]
        : []),
    ],
  };
  const account: NavGroup = {
    title: 'Compte',
    items: [
      ...(approved
        ? [{ href: '/partenaire/releves', label: 'Paiements et relevés', icon: Wallet }]
        : []),
      { href: '/partenaire/dossier', label: 'Documents et conditions', icon: FileText },
      {
        href: '/partenaire/notifications',
        label: 'Notifications',
        icon: Bell,
        badge: unread.data?.results.filter((n) => !n.readAt).length,
      },
      { href: '/partenaire/parametres', label: 'Paramètres', icon: Settings },
    ],
  };
  return (
    <SpaceShell
      variant="light"
      brand={<Logo href="/partenaire" />}
      identity={
        partner ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
              {initials(partner.displayName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{partner.displayName}</p>
              <p className="truncate text-xs text-text-secondary">
                {activity ? ACTIVITIES[activity].label : ''}, {placeOf(partner)}
              </p>
              {approved ? null : (
                <Badge tone={PARTNER_STATUS[partner.status].tone} className="mt-1">
                  {PARTNER_STATUS[partner.status].label}
                </Badge>
              )}
            </div>
          </div>
        ) : null
      }
      groups={[activity_, account]}
      footer={
        <p className="px-3 text-xs text-text-secondary">
          Données simulées en attendant le serveur.
        </p>
      }
      onLogout={() => logout.mutate(undefined)}
    >
      {children}
    </SpaceShell>
  );
}

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard
      allow={(u) => {
        if (u.role === 'partner' || (u.role === 'client' && u.partnerId)) return true;
        return u.role === 'client' ? '/devenir-partenaire/inscription' : false;
      }}
    >
      <Shell>{children}</Shell>
    </Guard>
  );
}
