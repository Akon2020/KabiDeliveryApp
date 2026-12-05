'use client';

import { Bike, Package, ShoppingBag } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  EmptyState,
  ListRow,
  PageHeader,
  Tabs,
} from '@/components/ui';
import {
  ACTIVE_ORDER_STATUSES,
  formatMoney,
  ORDER_STATUS,
  RIDE_STATUS,
  VEHICLE_KIND_LABELS,
} from '@/domain';
import { orderTitle, relativeDay, timeOf } from '@/lib/format';
import { useData } from '@/lib/providers';

type View = 'commandes' | 'trajets';

export default function OrdersPage() {
  const router = useRouter();
  const view: View = useSearchParams().get('vue') === 'trajets' ? 'trajets' : 'commandes';
  const [filter, setFilter] = useState<'all' | 'active' | 'past'>('all');
  const orders = useData(['orders', 'mine'], (s) => s.orders.listMine({ pageSize: 200 }));
  const rides = useData(['rides', 'mine'], (s) => s.rides.listMine());
  return (
    <>
      <PageHeader title="Commandes et trajets" />
      <Tabs
        value={view}
        onChange={(v) =>
          router.replace(v === 'trajets' ? '/compte/commandes?vue=trajets' : '/compte/commandes')
        }
        tabs={[
          { value: 'commandes', label: 'Commandes et colis', count: orders.data?.count },
          { value: 'trajets', label: 'Trajets', count: rides.data?.length },
        ]}
      />
      <div className="mt-4">
        {view === 'commandes' ? (
          <>
            <div className="mb-4">
              <Chips
                label="Filtrer"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: 'Toutes' },
                  { value: 'active', label: 'En cours' },
                  { value: 'past', label: 'Terminées' },
                ]}
              />
            </div>
            <Async query={orders}>
              {(page) => {
                const list = page.results.filter((o) =>
                  filter === 'all'
                    ? true
                    : filter === 'active'
                      ? ACTIVE_ORDER_STATUSES.includes(o.status)
                      : !ACTIVE_ORDER_STATUSES.includes(o.status),
                );
                return list.length === 0 ? (
                  <Card>
                    <EmptyState
                      icon={ShoppingBag}
                      title="Aucune commande"
                      action={<Button href="/commerces">Commander</Button>}
                    />
                  </Card>
                ) : (
                  <Card padded={false}>
                    <div className="divide-y divide-border px-4">
                      {list.map((o) => (
                        <ListRow
                          key={o.id}
                          href={`/compte/commandes/${o.id}`}
                          icon={o.kind === 'parcel' ? Package : ShoppingBag}
                          tone={o.kind === 'parcel' ? 'warning' : 'brand'}
                          title={`${orderTitle(o)}, ${o.reference}`}
                          subtitle={`${relativeDay(o.createdAt)}, ${timeOf(o.createdAt)}, ${formatMoney(o.total)}`}
                          right={
                            <Badge tone={ORDER_STATUS[o.status].tone}>
                              {ORDER_STATUS[o.status].label}
                            </Badge>
                          }
                        />
                      ))}
                    </div>
                  </Card>
                );
              }}
            </Async>
          </>
        ) : (
          <Async query={rides}>
            {(list) =>
              list.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={Bike}
                    title="Aucun trajet"
                    text="Les trajets se commandent depuis l'application mobile."
                  />
                </Card>
              ) : (
                <Card padded={false}>
                  <div className="divide-y divide-border px-4">
                    {list.map((r) => (
                      <ListRow
                        key={r.id}
                        href={`/compte/trajets/${r.id}`}
                        icon={Bike}
                        title={`${VEHICLE_KIND_LABELS[r.vehicleKind].label}, ${r.pickup.line} vers ${r.destination.line}`}
                        subtitle={`${relativeDay(r.createdAt)}, ${timeOf(r.createdAt)}, ${formatMoney(r.fare)}`}
                        right={
                          <Badge tone={RIDE_STATUS[r.status].tone}>
                            {RIDE_STATUS[r.status].label}
                          </Badge>
                        }
                      />
                    ))}
                  </div>
                </Card>
              )
            }
          </Async>
        )}
      </div>
    </>
  );
}
