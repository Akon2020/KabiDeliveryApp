'use client';

import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { Async, Button, Chips, Field, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { formatMoney, type ActivityKind } from '@/domain';
import { downloadCsv, exactDate } from '@/lib/format';
import { LOG_ICONS } from '@/lib/icons';
import { useData } from '@/lib/providers';

const KINDS: { value: ActivityKind | 'all'; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'order', label: 'Commandes' },
  { value: 'parcel', label: 'Colis' },
  { value: 'ride', label: 'Trajets' },
  { value: 'payment', label: 'Paiements' },
  { value: 'account', label: 'Compte' },
];

export default function ActivityPage() {
  const [kind, setKind] = useState<ActivityKind | 'all'>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const query = useData(['activity', kind, from, to], (s) =>
    s.account.listActivity({
      kinds: kind === 'all' ? undefined : [kind],
      from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
      to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined,
    }),
  );
  const exportCsv = () =>
    downloadCsv('kabi-activite.csv', [
      ['Date', 'Type', 'Opération', 'Détail', 'Montant (FC)'],
      ...(query.data ?? []).map((a) => [
        exactDate(a.at),
        KINDS.find((k) => k.value === a.kind)?.label ?? a.kind,
        a.title,
        a.detail,
        a.amount?.amount ?? '',
      ]),
    ]);
  return (
    <>
      <PageHeader
        title="Activité et exports"
        subtitle="Chaque opération, datée à la seconde."
        actions={
          <>
            <Button
              kind="secondary"
              icon={Download}
              onClick={exportCsv}
              disabled={!query.data?.length}
            >
              Export CSV
            </Button>
            <Button kind="secondary" icon={Printer} onClick={() => window.print()}>
              PDF
            </Button>
          </>
        }
      />
      <div className="no-print mb-4 flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1">
          <Chips label="Type d'opération" value={kind} onChange={setKind} options={KINDS} />
        </div>
        <Field label="Du" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label="Au" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <Async query={query}>
        {(rows) => (
          <DataTable
            label="Journal d'activité"
            rows={rows}
            rowKey={(r) => r.id}
            search={(r) => `${r.title} ${r.detail}`}
            pageSize={15}
            columns={[
              {
                key: 'at',
                header: 'Date',
                render: (r) => exactDate(r.at),
                sort: (r) => r.at,
                className: 'whitespace-nowrap',
              },
              {
                key: 'title',
                header: 'Opération',
                render: (r) => {
                  const Icon = LOG_ICONS[r.kind];
                  return (
                    <span className="flex items-center gap-2">
                      <Icon className="size-4 shrink-0 text-link" aria-hidden />
                      <span>
                        <span className="block font-medium">{r.title}</span>
                        <span className="block text-xs text-text-secondary">{r.detail}</span>
                      </span>
                    </span>
                  );
                },
              },
              {
                key: 'amount',
                header: 'Montant',
                render: (r) => (r.amount ? formatMoney(r.amount) : ''),
                sort: (r) => r.amount?.amount ?? 0,
                className: 'text-right whitespace-nowrap',
              },
              {
                key: 'receipt',
                header: 'Reçu',
                render: (r) =>
                  r.hasReceipt && r.link ? (
                    <Button
                      size="sm"
                      kind="ghost"
                      href={`/compte/recus/${r.link.kind === 'ride' ? 'trajet' : 'commande'}/${r.link.id}`}
                    >
                      Voir
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </Async>
    </>
  );
}
