import { Calendar, Package, ReceiptText, Search, ShoppingBag } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Card,
  Chips,
  Hero,
  IconButton,
  IconTile,
  Screen,
  Section,
  Segmented,
  styles,
  T,
} from '@/components/ui';
import {
  ACTIVE_ORDER_STATUSES,
  BOOKING_STATUS,
  formatMoney,
  ORDER_STATUS,
  RIDE_STATUS,
  VEHICLE_KIND_LABELS,
  type Tone,
} from '@/domain';
import { go, useData, useUser } from '@/lib/app';
import { orderTitle, relativeDay, timeOf, VEHICLE_ICONS } from '@/lib/helpers';

type Filter = 'all' | 'orders' | 'rides' | 'parcels' | 'bookings';

interface Entry {
  id: string;
  kind: Filter;
  at: string;
  active: boolean;
  title: string;
  subtitle: string;
  amount?: string;
  status: { label: string; tone: Tone };
  icon: typeof Package;
  path?: string;
}

export default function HistoryScreen() {
  const user = useUser();
  const [active, setActive] = useState<'active' | 'past'>('active');
  const [filter, setFilter] = useState<Filter>('all');
  const query = useData(
    ['history'],
    async (s): Promise<Entry[]> => {
      const [orders, rides, bookings] = await Promise.all([
        s.orders.listMine({ pageSize: 100 }),
        s.rides.listMine(),
        s.bookings.listMine(),
      ]);
      return [
        ...orders.results.map((o): Entry => ({
          id: o.id,
          kind: o.kind === 'parcel' ? 'parcels' : 'orders',
          at: o.createdAt,
          active: ACTIVE_ORDER_STATUSES.includes(o.status),
          title: orderTitle(o),
          subtitle: o.reference,
          amount: formatMoney(o.total),
          status: ORDER_STATUS[o.status],
          icon: o.kind === 'parcel' ? Package : ShoppingBag,
          path: o.status === 'payment_pending' ? `/payment/${o.id}` : `/order/${o.id}`,
        })),
        ...rides.map((r): Entry => ({
          id: r.id,
          kind: 'rides',
          at: r.createdAt,
          active: !['completed', 'cancelled', 'no_driver'].includes(r.status),
          title: `Course en ${VEHICLE_KIND_LABELS[r.vehicleKind].label.toLowerCase()}`,
          subtitle: `Vers ${r.destination.line}`,
          amount: formatMoney(r.fare),
          status: RIDE_STATUS[r.status],
          icon: VEHICLE_ICONS[r.vehicleKind],
          path: `/ride/${r.id}`,
        })),
        ...bookings.map((b): Entry => ({
          id: b.id,
          kind: 'bookings',
          at: b.createdAt,
          active: ['requested', 'confirmed'].includes(b.status),
          title: b.serviceName,
          subtitle: `${b.partnerName}, ${relativeDay(b.startsAt)} ${timeOf(b.startsAt)}`,
          status: BOOKING_STATUS[b.status],
          icon: Calendar,
          path: `/booking/${b.id}`,
        })),
      ].sort((a, b) => b.at.localeCompare(a.at));
    },
    !!user.id,
  );

  return (
    <Screen
      tab
      title="Historique"
      right={
        <IconButton
          icon={Search}
          label="Rechercher dans mon activité"
          onPress={() => go('/activity')}
        />
      }
      refreshing={query.isRefetching && !query.isLoading}
      onRefresh={() => void query.refetch()}
    >
      <Segmented
        value={active}
        onChange={setActive}
        options={[
          { value: 'active', label: 'En cours' },
          { value: 'past', label: 'Terminées' },
        ]}
      />
      <Chips
        scroll
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Tout' },
          { value: 'orders', label: 'Commandes' },
          { value: 'rides', label: 'Trajets' },
          { value: 'parcels', label: 'Colis' },
          { value: 'bookings', label: 'Rendez-vous' },
        ]}
      />
      <Async query={query}>
        {(all) => {
          const entries = all.filter(
            (e) => e.active === (active === 'active') && (filter === 'all' || e.kind === filter),
          );
          if (entries.length === 0) {
            return (
              <Hero
                icon={ReceiptText}
                title={active === 'active' ? 'Rien en cours' : 'Aucune opération terminée'}
                text="Vos commandes, trajets, colis et rendez-vous apparaîtront ici."
                action="Commander"
                onAction={() => go('/shops')}
              />
            );
          }
          const days = [...new Set(entries.map((e) => relativeDay(e.at)))];
          return days.map((day) => (
            <Section key={day} title={day}>
              {entries
                .filter((e) => relativeDay(e.at) === day)
                .map((e) => (
                  <Card
                    key={e.id}
                    onPress={e.path ? () => go(e.path ?? '') : undefined}
                    label={`${e.title}, ${e.status.label}`}
                    style={[styles.row, { gap: 12, padding: 12 }]}
                  >
                    <IconTile
                      icon={e.icon}
                      tone={e.kind === 'orders' ? 'brand' : 'navy'}
                      size={46}
                      round={false}
                    />
                    <View style={{ flex: 1 }}>
                      <T v="strong" numberOfLines={1}>
                        {e.title}
                      </T>
                      <T v="small" color="secondary" numberOfLines={2}>
                        {e.subtitle} · {timeOf(e.at)}
                      </T>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 5 }}>
                      {e.amount ? <T v="medium">{e.amount}</T> : null}
                      <Badge {...e.status} />
                    </View>
                  </Card>
                ))}
            </Section>
          ));
        }}
      </Async>
    </Screen>
  );
}
