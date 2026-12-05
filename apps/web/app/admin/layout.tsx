'use client';

import {
  Activity,
  BarChart3,
  Bike,
  Car,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  RotateCcw,
  ScrollText,
  Settings,
  ShieldCheck,
  Star,
  Store,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { Guard } from '@/components/layout/Guard';
import { Logo } from '@/components/layout/Logo';
import { SpaceShell, type NavGroup } from '@/components/layout/SpaceShell';
import { ADMIN_ROLE_LABELS, can, type Permission } from '@/domain';
import { useData, useLogout, useUser } from '@/lib/providers';

type Item = NavGroup['items'][number] & { permission: Permission };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Pilotage',
    items: [
      {
        href: '/admin',
        label: "Vue d'ensemble",
        icon: LayoutDashboard,
        exact: true,
        permission: 'admin.dashboard',
      },
      {
        href: '/admin/dispatch',
        label: 'Dispatch',
        icon: Activity,
        permission: 'admin.operations.view',
      },
      {
        href: '/admin/rapports',
        label: 'Rapports et exports',
        icon: BarChart3,
        permission: 'admin.dashboard',
      },
    ],
  },
  {
    title: 'Opérations',
    items: [
      {
        href: '/admin/commandes',
        label: 'Commandes',
        icon: ClipboardList,
        permission: 'admin.operations.view',
      },
      { href: '/admin/courses', label: 'Courses', icon: Car, permission: 'admin.operations.view' },
      {
        href: '/admin/coursiers',
        label: 'Coursiers et conducteurs',
        icon: Bike,
        permission: 'admin.partners.view',
      },
    ],
  },
  {
    title: 'Partenaires',
    items: [
      {
        href: '/admin/kyc',
        label: 'Dossiers KYC',
        icon: ShieldCheck,
        permission: 'admin.kyc.view',
      },
      {
        href: '/admin/partenaires',
        label: 'Partenaires',
        icon: Store,
        permission: 'admin.partners.view',
      },
      {
        href: '/admin/avis',
        label: 'Avis et contenus',
        icon: Star,
        permission: 'admin.complaints.view',
      },
    ],
  },
  {
    title: 'Clients et support',
    items: [
      {
        href: '/admin/clients',
        label: 'Clients',
        icon: Users,
        permission: 'admin.operations.view',
      },
      {
        href: '/admin/reclamations',
        label: 'Réclamations',
        icon: MessageSquareWarning,
        permission: 'admin.complaints.view',
      },
      {
        href: '/admin/campagnes',
        label: 'Campagnes',
        icon: Megaphone,
        permission: 'admin.complaints.view',
      },
    ],
  },
  {
    title: 'Finance',
    items: [
      {
        href: '/admin/transactions',
        label: 'Transactions',
        icon: Receipt,
        permission: 'admin.finance.view',
      },
      {
        href: '/admin/remboursements',
        label: 'Remboursements',
        icon: RotateCcw,
        permission: 'admin.finance.view',
      },
      {
        href: '/admin/versements',
        label: 'Versements',
        icon: Wallet,
        permission: 'admin.finance.view',
      },
    ],
  },
  {
    title: 'Plateforme',
    items: [
      {
        href: '/admin/villes',
        label: 'Villes et activités',
        icon: MapPin,
        permission: 'admin.settings.manage',
      },
      {
        href: '/admin/conditions',
        label: 'Conditions',
        icon: FileText,
        permission: 'admin.dashboard',
      },
      {
        href: '/admin/equipe',
        label: 'Équipe et rôles',
        icon: UserCog,
        permission: 'admin.users.manage',
      },
      {
        href: '/admin/audit',
        label: "Journal d'audit",
        icon: ScrollText,
        permission: 'admin.audit.view',
      },
      {
        href: '/admin/parametres',
        label: 'Paramètres',
        icon: Settings,
        permission: 'admin.settings.manage',
      },
    ],
  },
];

function Shell({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const logout = useLogout('/admin/connexion');
  const overview = useData(
    ['admin-overview', ''],
    (s) => s.admin.overview(),
    can(user, 'admin.dashboard'),
  );
  const badges: Record<string, number | undefined> = {
    '/admin/commandes': overview.data?.activeOrders,
    '/admin/kyc': overview.data?.pendingFiles,
    '/admin/reclamations': overview.data?.openComplaints,
  };
  const groups = GROUPS.map((g) => ({
    title: g.title,
    items: g.items
      .filter((i) => can(user, i.permission))
      .map((i) => ({ ...i, badge: badges[i.href] })),
  })).filter((g) => g.items.length > 0);
  return (
    <SpaceShell
      variant="dark"
      brand={
        <div className="flex items-center justify-between gap-2">
          <Logo href="/admin" />
          <span className="text-xs font-semibold text-navy">Admin</span>
        </div>
      }
      groups={groups}
      footer={
        <div className="rounded-xl bg-white/10 px-3 py-2 text-xs">
          <p className="font-semibold">Compte démo</p>
          <p className="text-white/70">
            Rôle : {(user.adminRoles ?? []).map((r) => ADMIN_ROLE_LABELS[r]).join(', ')}
          </p>
        </div>
      }
      onLogout={() => logout.mutate(undefined)}
    >
      {children}
    </SpaceShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/admin/connexion') return <>{children}</>;
  return (
    <Guard allow={(u) => u.role === 'admin'} login="/admin/connexion">
      <Shell>{children}</Shell>
    </Guard>
  );
}
