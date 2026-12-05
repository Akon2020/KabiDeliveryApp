'use client';

import { useRouter } from 'next/navigation';
import { cityFilter } from '@/components/admin/CityFilter';
import { Badge } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  ACTIVITIES,
  getCity,
  PARTNER_STATUS,
  type Partner,
  type PartnerActivityType,
  type PartnerStatus,
} from '@/domain';
import { exactDate } from '@/lib/format';

export function PartnersTable({ rows, label }: { rows: Partner[]; label: string }) {
  const router = useRouter();
  return (
    <DataTable
      label={label}
      rows={rows}
      rowKey={(p) => p.id}
      onRowClick={(p) => router.push(`/admin/partenaires/${p.id}`)}
      search={(p) => `${p.displayName} ${p.contactName} ${p.contactPhone}`}
      searchPlaceholder="Nom, responsable, téléphone"
      filters={[
        {
          key: 'status',
          label: 'Tous les statuts',
          options: (Object.keys(PARTNER_STATUS) as PartnerStatus[]).map((s) => ({
            value: s,
            label: PARTNER_STATUS[s].label,
          })),
          match: (p, v) => p.status === v,
        },
        {
          key: 'activity',
          label: 'Toutes les activités',
          options: (Object.keys(ACTIVITIES) as PartnerActivityType[]).map((a) => ({
            value: a,
            label: ACTIVITIES[a].label,
          })),
          match: (p, v) => p.activities.some((a) => a.type === v),
        },
        { ...cityFilter, match: (p, v) => p.cityId === v },
      ]}
      columns={[
        {
          key: 'name',
          header: 'Partenaire',
          render: (p) => <span className="font-medium">{p.displayName}</span>,
          sort: (p) => p.displayName,
        },
        {
          key: 'activity',
          header: 'Activité',
          render: (p) => p.activities.map((a) => ACTIVITIES[a.type].label).join(', '),
        },
        { key: 'city', header: 'Ville', render: (p) => getCity(p.cityId)?.name },
        {
          key: 'since',
          header: 'Inscrit le',
          render: (p) => exactDate(p.createdAt),
          sort: (p) => p.createdAt,
        },
        {
          key: 'status',
          header: 'Statut',
          render: (p) => (
            <Badge tone={PARTNER_STATUS[p.status].tone}>{PARTNER_STATUS[p.status].label}</Badge>
          ),
        },
      ]}
    />
  );
}
