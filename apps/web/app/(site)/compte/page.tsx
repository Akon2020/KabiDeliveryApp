'use client';

import { Bike, CalendarDays, Package, Receipt, ShoppingBag, Store } from 'lucide-react';
import Link from 'next/link';
import {
  Async,
  Badge,
  Button,
  Card,
  EmptyState,
  ListRow,
  PageHeader,
  StatCard,
} from '@/components/ui';
import { ACTIVE_ORDER_STATUSES, formatMoney, ORDER_STATUS } from '@/domain';
import { orderTitle, relativeDay, timeOf } from '@/lib/format';
import { useData, useUser } from '@/lib/providers';

export default function AccountHome() {
  const user = useUser();
  const query = useData(['account-home'], async (s) => {
    const [orders, rides, bookings, activity] = await Promise.all([
      s.orders.listMine({ pageSize: 100 }),
      s.rides.listMine(),
      s.bookings.listMine(),
      s.account.listActivity(),
    ]);
    return { orders: orders.results, rides, bookings, activity };
  });
  return (
    <>
      <PageHeader
        title={`Bonjour ${user.firstName}`}
        subtitle="Vos commandes, trajets et rendez-vous en un coup d'oeil."
        actions={
          <Button href="/commerces" icon={ShoppingBag}>
            Commander
          </Button>
        }
      />
      <Async query={query}>
        {({ orders, rides, bookings, activity }) => {
          const active = orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status));
          const spent = orders
            .filter((o) => o.status === 'delivered')
            .reduce((n, o) => n + o.total.amount, 0);
          return (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="En cours"
                  value={active.length}
                  icon={Package}
                  tone="navy"
                  href="/compte/commandes"
                />
                <StatCard
                  label="Commandes livrées"
                  value={orders.filter((o) => o.status === 'delivered').length}
                  icon={Receipt}
                />
                <StatCard
                  label="Trajets"
                  value={rides.length}
                  icon={Bike}
                  href="/compte/commandes?vue=trajets"
                />
                <StatCard label="Dépensé" value={formatMoney(spent)} icon={Store} tone="warning" />
              </div>
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card
                  title="Commandes en cours"
                  action={
                    <Link href="/compte/commandes" className="text-sm text-link">
                      Tout voir
                    </Link>
                  }
                >
                  {active.length === 0 ? (
                    <EmptyState
                      icon={ShoppingBag}
                      title="Aucune commande en cours"
                      action={
                        <Button href="/commerces" kind="secondary">
                          Explorer les commerces
                        </Button>
                      }
                    />
                  ) : (
                    <div className="divide-y divide-border">
                      {active.map((o) => (
                        <ListRow
                          key={o.id}
                          href={`/compte/commandes/${o.id}`}
                          icon={o.kind === 'parcel' ? Package : ShoppingBag}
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
                  )}
                </Card>
                <Card
                  title="Prochains rendez-vous"
                  action={
                    <Link href="/compte/reservations" className="text-sm text-link">
                      Tout voir
                    </Link>
                  }
                >
                  {bookings.filter((b) => ['requested', 'confirmed'].includes(b.status)).length ===
                  0 ? (
                    <EmptyState
                      icon={CalendarDays}
                      title="Aucun rendez-vous"
                      action={
                        <Button href="/prestataires" kind="secondary">
                          Trouver un prestataire
                        </Button>
                      }
                    />
                  ) : (
                    <div className="divide-y divide-border">
                      {bookings
                        .filter((b) => ['requested', 'confirmed'].includes(b.status))
                        .map((b) => (
                          <ListRow
                            key={b.id}
                            icon={CalendarDays}
                            title={`${b.serviceName}, ${b.partnerName}`}
                            subtitle={`${relativeDay(b.startsAt)}, ${timeOf(b.startsAt)}`}
                            href="/compte/reservations"
                          />
                        ))}
                    </div>
                  )}
                </Card>
              </div>
              <Card
                title="Activité récente"
                action={
                  <Link href="/compte/activite" className="text-sm text-link">
                    Journal complet
                  </Link>
                }
              >
                <ul className="divide-y divide-border">
                  {activity.slice(0, 6).map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="block truncate text-text-secondary">{a.detail}</span>
                      </span>
                      <span className="shrink-0 text-right text-text-secondary">
                        {a.amount ? (
                          <span className="block font-medium text-text">
                            {formatMoney(a.amount)}
                          </span>
                        ) : null}
                        {relativeDay(a.at)}, {timeOf(a.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          );
        }}
      </Async>
    </>
  );
}
