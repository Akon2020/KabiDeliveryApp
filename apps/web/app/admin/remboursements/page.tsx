'use client';

import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { formatMoney, REFUND_STATUS } from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

export default function RefundsPage() {
  const allowed = useCan()('admin.finance.export');
  const query = useData(['admin-refunds'], (s) => s.admin.listRefunds());
  const decide = useAction(
    (s, x: { id: string; approve: boolean }) => s.admin.decideRefund(x.id, x.approve),
    { success: 'Remboursement traité' },
  );
  return (
    <Can permission="admin.finance.view">
      <PageHeader
        title="Remboursements"
        subtitle="Demandes de remboursement à valider par la finance."
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Remboursements"
            rows={list}
            rowKey={(r) => r.id}
            search={(r) => `${r.reference} ${r.clientName}`}
            columns={[
              {
                key: 'ref',
                header: 'Référence',
                className: 'whitespace-nowrap',
                render: (r) => <span className="font-medium">{r.reference}</span>,
              },
              {
                key: 'date',
                header: 'Demandé le',
                render: (r) => exactDate(r.createdAt),
                sort: (r) => r.createdAt,
              },
              { key: 'client', header: 'Client', render: (r) => r.clientName },
              { key: 'reason', header: 'Motif', render: (r) => r.reason },
              {
                key: 'amount',
                header: 'Montant',
                render: (r) => formatMoney(r.amount),
                sort: (r) => r.amount.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (r) => (
                  <Badge tone={REFUND_STATUS[r.status].tone}>{REFUND_STATUS[r.status].label}</Badge>
                ),
              },
              {
                key: 'action',
                header: 'Action',
                render: (r) =>
                  allowed && r.status === 'requested' ? (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => decide.mutate({ id: r.id, approve: true })}>
                        Rembourser
                      </Button>
                      <Button
                        size="sm"
                        kind="secondary"
                        onClick={() => decide.mutate({ id: r.id, approve: false })}
                      >
                        Refuser
                      </Button>
                    </div>
                  ) : null,
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
