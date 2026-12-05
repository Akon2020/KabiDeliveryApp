'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import { BarChart, compactFc } from '@/components/BarChart';
import { Can, useCan } from '@/components/admin/Can';
import { CityFilter } from '@/components/admin/CityFilter';
import { Async, Button, Card, PageHeader } from '@/components/ui';
import { formatMoney, getCity } from '@/domain';
import { downloadCsv } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function ReportsPage() {
  const allowed = useCan();
  const [cityId, setCity] = useState('');
  const query = useData(['admin-overview', cityId], (s) => s.admin.overview(cityId || undefined));
  return (
    <Can permission="admin.dashboard">
      <PageHeader
        title="Rapports et exports"
        subtitle="Indicateurs par ville et par période."
        actions={
          <>
            <CityFilter value={cityId} onChange={setCity} />
            {allowed('admin.finance.export') ? (
              <Button
                kind="secondary"
                icon={Download}
                disabled={!query.data}
                onClick={() =>
                  downloadCsv('kabi-rapport.csv', [
                    ['Date', 'Commandes', "Chiffre d'affaires (FC)"],
                    ...(query.data?.series ?? []).map((p) => [p.date, p.orders, p.sales]),
                  ])
                }
              >
                Export CSV
              </Button>
            ) : null}
          </>
        }
      />
      <Async query={query}>
        {(o) => (
          <div className="flex flex-col gap-6">
            <Card title="Chiffre d'affaires par jour">
              <BarChart
                label="Chiffre d'affaires par jour"
                points={o.series.map((p) => ({ label: p.date.slice(8), value: p.sales }))}
                format={compactFc}
              />
            </Card>
            <Card title="Par ville" padded={false}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-text-secondary">
                      <th className="px-5 py-3">Ville</th>
                      <th className="px-5 py-3">Commandes</th>
                      <th className="px-5 py-3">Chiffre d&apos;affaires</th>
                      <th className="px-5 py-3">Panier moyen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.byCity.map((c) => (
                      <tr key={c.cityId} className="border-b border-border last:border-0">
                        <td className="px-5 py-3 font-medium">{getCity(c.cityId)?.name}</td>
                        <td className="px-5 py-3">{c.orders}</td>
                        <td className="px-5 py-3">{formatMoney(c.sales)}</td>
                        <td className="px-5 py-3">
                          {c.orders ? formatMoney(Math.round(c.sales / c.orders)) : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </Async>
    </Can>
  );
}
