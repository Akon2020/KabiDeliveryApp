'use client';

import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, Notice, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { formatMoney } from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

export default function PayoutsPage() {
  const allowed = useCan()('admin.finance.export');
  const query = useData(['admin-payouts'], (s) => s.admin.listPayouts());
  const pay = useAction((s, id: string) => s.admin.markPayoutPaid(id), {
    success: 'Versement marqué payé',
  });
  return (
    <Can permission="admin.finance.view">
      <PageHeader title="Versements" subtitle="Versements aux partenaires, par période." />
      <div className="mb-4">
        <Notice tone="warning">
          Commissions et calendrier de versement : À compléter. Les montants affichés sont les
          ventes brutes.
        </Notice>
      </div>
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Versements"
            rows={list}
            rowKey={(p) => p.id}
            search={(p) => `${p.reference} ${p.partnerName}`}
            filters={[
              {
                key: 'status',
                label: 'Tous',
                options: [
                  { value: 'pending', label: 'À verser' },
                  { value: 'paid', label: 'Versés' },
                ],
                match: (p, v) => p.status === v,
              },
            ]}
            columns={[
              {
                key: 'ref',
                header: 'Référence',
                className: 'whitespace-nowrap',
                render: (p) => <span className="font-medium">{p.reference}</span>,
              },
              {
                key: 'partner',
                header: 'Partenaire',
                render: (p) => p.partnerName,
                sort: (p) => p.partnerName,
              },
              { key: 'period', header: 'Période', render: (p) => p.periodLabel },
              {
                key: 'gross',
                header: 'Ventes brutes',
                render: (p) => formatMoney(p.grossSales),
                sort: (p) => p.grossSales.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (p) => (
                  <Badge tone={p.status === 'paid' ? 'success' : 'warning'}>
                    {p.status === 'paid' ? `Versé le ${exactDate(p.paidAt ?? '')}` : 'À verser'}
                  </Badge>
                ),
              },
              {
                key: 'action',
                header: 'Action',
                render: (p) =>
                  allowed && p.status === 'pending' ? (
                    <Button size="sm" kind="secondary" onClick={() => pay.mutate(p.id)}>
                      Marquer payé
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
