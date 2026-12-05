'use client';

import { FileText } from 'lucide-react';
import { BarChart, compactFc } from '@/components/BarChart';
import { RequireApproved } from '@/components/partner/Locked';
import { Async, Badge, Card, KeyValue, ListRow, PageHeader } from '@/components/ui';
import { formatMoney } from '@/domain';
import { useData } from '@/lib/providers';

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const FINANCE = [
  'Commission',
  'Base de calcul',
  'Frais',
  "Mode d'encaissement",
  'Calendrier de versement',
];

export default function StatementsPage() {
  const stats = useData(['partner-stats', 30], (s) => s.partnerSpace.stats(30));
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });
  return (
    <>
      <PageHeader
        title="Paiements et relevés"
        subtitle="Relevé des opérations réalisées via Kabi Delivery."
      />
      <RequireApproved>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Card title="Ventes sur 30 jours">
            <Async query={stats} rows={2}>
              {(s) => (
                <>
                  <p className="mb-4 text-2xl font-semibold">{formatMoney(s.sales)}</p>
                  <BarChart
                    label="Ventes des 30 derniers jours"
                    points={s.series.map((p) => ({ label: p.date.slice(8), value: p.sales }))}
                    format={compactFc}
                  />
                </>
              )}
            </Async>
          </Card>
          <div className="flex flex-col gap-6">
            <Card title="Modalités financières">
              {FINANCE.map((f) => (
                <KeyValue key={f} label={f} value={<Badge tone="warning">À compléter</Badge>} />
              ))}
            </Card>
            <Card title="Relevés mensuels" padded>
              <div className="divide-y divide-border">
                {months.map((m) => (
                  <ListRow
                    key={m}
                    icon={FileText}
                    title={MONTH.format(new Date(`${m}-15`)).replace(/^./, (c) => c.toUpperCase())}
                    href={`/partenaire/releves/${m}`}
                  />
                ))}
              </div>
            </Card>
          </div>
        </div>
      </RequireApproved>
    </>
  );
}
