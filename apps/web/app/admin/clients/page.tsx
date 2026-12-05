'use client';

import { Can } from '@/components/admin/Can';
import { cityFilter } from '@/components/admin/CityFilter';
import { Async, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { formatMoney, formatRdcPhone, getCity } from '@/domain';
import { dateOf } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function ClientsPage() {
  const query = useData(['admin-clients'], (s) => s.admin.listClients());
  return (
    <Can permission="admin.operations.view">
      <PageHeader title="Clients" subtitle="Comptes clients de démonstration." />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Clients"
            rows={list}
            rowKey={(c) => c.id}
            search={(c) => `${c.firstName} ${c.lastName} ${c.phone ?? ''}`}
            filters={[{ ...cityFilter, match: (c, v) => c.cityId === v }]}
            columns={[
              {
                key: 'name',
                header: 'Nom',
                render: (c) => (
                  <span className="font-medium">{`${c.firstName} ${c.lastName}`}</span>
                ),
                sort: (c) => c.lastName,
              },
              { key: 'phone', header: 'Téléphone', render: (c) => formatRdcPhone(c.phone ?? '') },
              { key: 'city', header: 'Ville', render: (c) => getCity(c.cityId ?? '')?.name ?? '' },
              {
                key: 'orders',
                header: 'Commandes',
                render: (c) => c.orders,
                sort: (c) => c.orders,
              },
              {
                key: 'spent',
                header: 'Dépensé',
                render: (c) => formatMoney(c.spent),
                sort: (c) => c.spent,
              },
              {
                key: 'since',
                header: 'Inscrit le',
                render: (c) => dateOf(c.createdAt),
                sort: (c) => c.createdAt,
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
