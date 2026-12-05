import { Package } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { Async, Badge, Button, Card, Hero, Section, styles, T, Timeline } from '@/components/ui';
import { DELIVERY_STATUS, formatMoney, type Delivery, type Partner } from '@/domain';
import { go, useAction, useData } from '@/lib/app';
import { placeOf } from '@/lib/helpers';

export function DeliveryCard({
  delivery,
  children,
}: {
  delivery: Delivery;
  children?: React.ReactNode;
}) {
  return (
    <Card style={{ gap: 12 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T v="heading">{formatMoney(delivery.fee)}</T>
        <Badge {...DELIVERY_STATUS[delivery.status]} />
      </View>
      <Timeline
        steps={[
          ...delivery.stops.map((s, i) => ({
            title: s.address.label ?? s.address.line,
            detail: `Enlèvement ${i + 1}, ${s.address.line}`,
            state: s.pickedUpAt ? ('done' as const) : ('current' as const),
          })),
          {
            title: delivery.dropoff.line,
            detail: `Remise, ${placeOf(delivery.dropoff)}`,
            state: delivery.status === 'delivered' ? ('done' as const) : ('todo' as const),
          },
        ]}
      />
      {children}
    </Card>
  );
}

export function DeliveryRequests({ partner }: { partner: Partner }) {
  const query = useData(['deliveries', partner.id], async (s) => {
    const [open, mine] = await Promise.all([
      s.orders.listAvailableDeliveries(partner.cityId),
      s.orders.listCourierDeliveries(partner.id),
    ]);
    return { open, active: mine.filter((d) => !['delivered', 'failed'].includes(d.status)) };
  });
  const accept = useAction((s, d: Delivery) => s.orders.acceptDelivery(d.id, partner.id), {
    onSuccess: (order) => go(`/mission/${order.id}`),
  });
  return (
    <Async query={query}>
      {({ open, active }) => (
        <>
          {active.length ? (
            <Section title="Mission en cours">
              {active.map((d) => (
                <DeliveryCard key={d.id} delivery={d}>
                  <Button title="Continuer" onPress={() => go(`/mission/${d.orderId}`)} />
                </DeliveryCard>
              ))}
            </Section>
          ) : null}
          {open.length ? (
            <Section title={`Missions disponibles (${open.length})`}>
              {open.map((d) => (
                <DeliveryCard key={d.id} delivery={d}>
                  <Button
                    title="Accepter la mission"
                    disabled={!partner.isAvailable || active.length > 0}
                    loading={accept.isPending}
                    onPress={() => accept.mutate(d)}
                  />
                </DeliveryCard>
              ))}
            </Section>
          ) : active.length === 0 ? (
            <Hero
              icon={Package}
              title="Aucune mission"
              text="Les livraisons de votre ville arrivent ici. (Clients simulés)"
            />
          ) : null}
        </>
      )}
    </Async>
  );
}
