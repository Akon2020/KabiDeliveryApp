'use client';

import { Can } from '@/components/admin/Can';
import { cityFilter } from '@/components/admin/CityFilter';
import { Async, Badge, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { formatMoney, getCity, RIDE_STATUS, VEHICLE_KIND_LABELS, type RideStatus } from '@/domain';
import { exactDate } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function AdminRidesPage() {
  const query = useData(['admin-rides'], (s) => s.admin.listRides());
  return (
    <Can permission="admin.operations.view">
      <PageHeader title="Courses" subtitle="Transport à la demande, toutes villes." />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Courses"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(r) => r.id}
            search={(r) => `${r.reference} ${r.clientName} ${r.driverName ?? ''}`}
            filters={[
              {
                key: 'status',
                label: 'Tous les statuts',
                options: (Object.keys(RIDE_STATUS) as RideStatus[]).map((s) => ({
                  value: s,
                  label: RIDE_STATUS[s].label,
                })),
                match: (r, v) => r.status === v,
              },
              { ...cityFilter, match: (r, v) => r.cityId === v },
            ]}
            columns={[
              {
                key: 'ref',
                header: 'Référence',
                className: 'whitespace-nowrap',
                render: (r) => <span className="font-medium">{r.reference}</span>,
                sort: (r) => r.reference,
              },
              {
                key: 'date',
                header: 'Date',
                render: (r) => exactDate(r.createdAt),
                sort: (r) => r.createdAt,
              },
              {
                key: 'kind',
                header: 'Véhicule',
                render: (r) => VEHICLE_KIND_LABELS[r.vehicleKind].label,
              },
              { key: 'client', header: 'Client', render: (r) => r.clientName },
              { key: 'driver', header: 'Conducteur', render: (r) => r.driverName ?? '' },
              { key: 'city', header: 'Ville', render: (r) => getCity(r.cityId)?.name },
              {
                key: 'fare',
                header: 'Tarif',
                render: (r) => formatMoney(r.fare),
                sort: (r) => r.fare.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (r) => (
                  <Badge tone={RIDE_STATUS[r.status].tone}>{RIDE_STATUS[r.status].label}</Badge>
                ),
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
