'use client';

import { useRouter } from 'next/navigation';
import { Can } from '@/components/admin/Can';
import { cityFilter } from '@/components/admin/CityFilter';
import { Async, Badge, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  formatMoney,
  getCity,
  ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
  type OrderStatus,
} from '@/domain';
import { exactDate, orderTitle } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function AdminOrdersPage() {
  const router = useRouter();
  const query = useData(['admin-orders'], (s) => s.admin.listOrders());
  return (
    <Can permission="admin.operations.view">
      <PageHeader title="Commandes" subtitle="Toutes les commandes et colis, toutes villes." />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Commandes"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(o) => o.id}
            onRowClick={(o) => router.push(`/admin/commandes/${o.id}`)}
            search={(o) => `${o.reference} ${o.clientName} ${orderTitle(o)}`}
            searchPlaceholder="Référence, client, commerce"
            filters={[
              {
                key: 'status',
                label: 'Tous les statuts',
                options: (Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => ({
                  value: s,
                  label: ORDER_STATUS[s].label,
                })),
                match: (o, v) => o.status === v,
              },
              { ...cityFilter, match: (o, v) => o.cityId === v },
              {
                key: 'kind',
                label: 'Tous les types',
                options: [
                  { value: 'products', label: 'Commandes' },
                  { value: 'parcel', label: 'Colis' },
                ],
                match: (o, v) => o.kind === v,
              },
            ]}
            columns={[
              {
                key: 'ref',
                header: 'Référence',
                className: 'whitespace-nowrap',
                render: (o) => <span className="font-medium">{o.reference}</span>,
                sort: (o) => o.reference,
              },
              {
                key: 'date',
                header: 'Date',
                render: (o) => exactDate(o.createdAt),
                sort: (o) => o.createdAt,
                className: 'whitespace-nowrap',
              },
              {
                key: 'client',
                header: 'Client',
                render: (o) => o.clientName,
                sort: (o) => o.clientName,
              },
              { key: 'shops', header: 'Commerces', render: (o) => orderTitle(o) },
              { key: 'city', header: 'Ville', render: (o) => getCity(o.cityId)?.name },
              {
                key: 'total',
                header: 'Montant',
                render: (o) => formatMoney(o.total),
                sort: (o) => o.total.amount,
              },
              {
                key: 'pay',
                header: 'Paiement',
                render: (o) => (
                  <span>
                    {PAYMENT_METHOD_LABELS[o.paymentMethod]},{' '}
                    <span className="text-text-secondary">
                      {PAYMENT_STATUS[o.paymentStatus].label.toLowerCase()}
                    </span>
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Statut',
                render: (o) => (
                  <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                ),
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
