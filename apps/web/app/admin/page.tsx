'use client';

import { Bike, Car, ClipboardList, MessageSquareWarning, ShieldCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BarChart, compactFc, dayLabel } from '@/components/BarChart';
import { Can } from '@/components/admin/Can';
import { CityFilter } from '@/components/admin/CityFilter';
import { Async, Badge, Card, ListRow, PageHeader, StatCard } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { can, formatMoney, getCity, ORDER_STATUS, PAYMENT_METHOD_LABELS } from '@/domain';
import { dayOf, orderTitle, timeOf } from '@/lib/format';
import { useData, useUser } from '@/lib/providers';

export default function AdminOverviewPage() {
  const user = useUser();
  const router = useRouter();
  const [cityId, setCity] = useState('');
  const overview = useData(['admin-overview', cityId], (s) =>
    s.admin.overview(cityId || undefined),
  );
  const orders = useData(
    ['admin-orders'],
    (s) => s.admin.listOrders(),
    can(user, 'admin.operations.view'),
  );
  return (
    <Can permission="admin.dashboard">
      <PageHeader
        title="Opérations du jour"
        subtitle={`${dayOf(new Date().toISOString())}, données de démonstration`}
        actions={<CityFilter value={cityId} onChange={setCity} />}
      />
      <Async query={overview}>
        {(o) => {
          const max = Math.max(1, ...o.byCity.map((c) => c.orders));
          return (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
                <div className="rounded-2xl bg-navy p-5 text-white xl:col-span-2">
                  <p className="text-sm text-white/80">Chiffre d&apos;affaires</p>
                  <p className="mt-1 text-2xl font-semibold">{formatMoney(o.sales)}</p>
                  <p className="mt-1 text-xs text-white/70">{o.orders} commandes au total</p>
                </div>
                <StatCard
                  label="Commandes actives"
                  value={o.activeOrders}
                  icon={ClipboardList}
                  href="/admin/commandes"
                />
                <StatCard
                  label="Courses actives"
                  value={o.activeRides}
                  icon={Car}
                  href="/admin/courses"
                />
                <StatCard
                  label="Dossiers KYC"
                  value={o.pendingFiles}
                  icon={ShieldCheck}
                  tone="warning"
                  href="/admin/kyc"
                />
                <StatCard
                  label="Réclamations"
                  value={o.openComplaints}
                  icon={MessageSquareWarning}
                  tone="danger"
                  href="/admin/reclamations"
                />
              </div>
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <Card title="Commandes par ville">
                  <ul className="flex flex-col gap-4">
                    {o.byCity.map((c) => (
                      <li key={c.cityId}>
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{getCity(c.cityId)?.name}</span>
                          <span>{c.orders}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-surface-muted">
                          <div
                            className="h-2 rounded-full bg-teal-700"
                            style={{ width: `${(c.orders / max) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card title="Chiffre d'affaires de la semaine">
                  <BarChart
                    label="Chiffre d'affaires sur 7 jours"
                    points={o.series
                      .slice(-7)
                      .map((p) => ({ label: dayLabel(p.date), value: p.sales }))}
                    format={compactFc}
                  />
                </Card>
                <Card title="À traiter">
                  <div className="divide-y divide-border">
                    <ListRow
                      icon={ShieldCheck}
                      tone="warning"
                      title={`${o.pendingFiles} dossier(s) KYC`}
                      subtitle="À vérifier"
                      href="/admin/kyc"
                    />
                    <ListRow
                      icon={MessageSquareWarning}
                      tone="danger"
                      title={`${o.openComplaints} réclamation(s)`}
                      subtitle="Ouvertes"
                      href="/admin/reclamations"
                    />
                    <ListRow
                      icon={Bike}
                      tone="brand"
                      title={`${o.availableCouriers} coursier(s) disponible(s)`}
                      subtitle="Dispatch"
                      href="/admin/dispatch"
                    />
                    <ListRow
                      icon={Users}
                      tone="navy"
                      title={`${o.clients} clients, ${o.partners} partenaires`}
                      subtitle="Comptes"
                      href="/admin/clients"
                    />
                  </div>
                </Card>
              </div>
            </div>
          );
        }}
      </Async>
      {can(user, 'admin.operations.view') ? (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Commandes récentes</h2>
            <Link href="/admin/commandes" className="text-sm text-link">
              Toutes les commandes
            </Link>
          </div>
          <Async query={orders}>
            {(list) => (
              <DataTable
                label="Commandes récentes"
                rows={list.filter((x) => !cityId || x.cityId === cityId).slice(0, 8)}
                rowKey={(x) => x.id}
                onRowClick={(x) => router.push(`/admin/commandes/${x.id}`)}
                pageSize={8}
                columns={[
                  {
                    key: 'ref',
                    header: 'Référence',
                    className: 'whitespace-nowrap',
                    render: (x) => (
                      <span className="font-medium text-navy dark:text-white">{x.reference}</span>
                    ),
                  },
                  { key: 'client', header: 'Client', render: (x) => x.clientName },
                  { key: 'shops', header: 'Commerces', render: (x) => orderTitle(x) },
                  { key: 'city', header: 'Ville', render: (x) => getCity(x.cityId)?.name },
                  { key: 'amount', header: 'Montant', render: (x) => formatMoney(x.total) },
                  {
                    key: 'pay',
                    header: 'Paiement',
                    render: (x) =>
                      `${PAYMENT_METHOD_LABELS[x.paymentMethod]}, ${timeOf(x.createdAt)}`,
                  },
                  {
                    key: 'status',
                    header: 'Statut',
                    render: (x) => (
                      <Badge tone={ORDER_STATUS[x.status].tone}>
                        {ORDER_STATUS[x.status].label}
                      </Badge>
                    ),
                  },
                ]}
              />
            )}
          </Async>
        </section>
      ) : null}
    </Can>
  );
}
