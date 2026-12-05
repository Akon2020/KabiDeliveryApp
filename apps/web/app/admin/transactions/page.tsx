'use client';

import { Download } from 'lucide-react';
import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  formatMoney,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
  type PaymentMethod,
  type PaymentStatus,
} from '@/domain';
import { downloadCsv, exactDate } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function TransactionsPage() {
  const allowed = useCan();
  const query = useData(['admin-payments'], (s) => s.admin.listPayments());
  return (
    <Can permission="admin.finance.view">
      <PageHeader
        title="Transactions"
        subtitle="Paiements mobile money et espèces."
        actions={
          allowed('admin.finance.export') ? (
            <Button
              kind="secondary"
              icon={Download}
              disabled={!query.data}
              onClick={() =>
                downloadCsv('kabi-transactions.csv', [
                  ['Date', 'Référence', 'Objet', 'Moyen', 'Montant (FC)', 'Statut'],
                  ...(query.data ?? []).map((p) => [
                    exactDate(p.createdAt),
                    p.transactionRef ?? p.id,
                    `${p.payable.kind} ${p.payable.id}`,
                    PAYMENT_METHOD_LABELS[p.method],
                    p.amount.amount,
                    PAYMENT_STATUS[p.status].label,
                  ]),
                ])
              }
            >
              Export CSV
            </Button>
          ) : undefined
        }
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Transactions"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(p) => p.id}
            search={(p) => `${p.transactionRef ?? ''} ${p.payable.id}`}
            filters={[
              {
                key: 'method',
                label: 'Tous les moyens',
                options: (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => ({
                  value: m,
                  label: PAYMENT_METHOD_LABELS[m],
                })),
                match: (p, v) => p.method === v,
              },
              {
                key: 'status',
                label: 'Tous les statuts',
                options: (Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((s) => ({
                  value: s,
                  label: PAYMENT_STATUS[s].label,
                })),
                match: (p, v) => p.status === v,
              },
            ]}
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (p) => exactDate(p.createdAt),
                sort: (p) => p.createdAt,
              },
              { key: 'ref', header: 'Référence', render: (p) => p.transactionRef ?? '' },
              { key: 'method', header: 'Moyen', render: (p) => PAYMENT_METHOD_LABELS[p.method] },
              {
                key: 'amount',
                header: 'Montant',
                render: (p) => formatMoney(p.amount),
                sort: (p) => p.amount.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (p) => (
                  <Badge tone={PAYMENT_STATUS[p.status].tone}>
                    {PAYMENT_STATUS[p.status].label}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
