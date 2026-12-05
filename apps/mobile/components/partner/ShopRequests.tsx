import { ClipboardList } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  Divider,
  Hero,
  KeyValue,
  Notice,
  Section,
  styles,
  T,
} from '@/components/ui';
import { PARTNER_ORDER_STATUS, type Order, type Partner, type PartnerOrder } from '@/domain';
import { confirm, useAction, useData } from '@/lib/app';
import { timeOf } from '@/lib/helpers';

const DELAYS = [10, 20, 30, 45];

function Request({ order, part }: { order: Order; part: PartnerOrder }) {
  const [delay, setDelay] = useState(20);
  const accept = useAction((s) => s.orders.acceptPartnerOrder(part.id, { readyInMinutes: delay }));
  const reject = useAction((s) => s.orders.rejectPartnerOrder(part.id, 'Indisponible'));
  const prepare = useAction((s) => s.orders.startPreparation(part.id));
  const ready = useAction((s) => s.orders.markReady(part.id), { success: 'Commande prête' });
  return (
    <Card style={{ gap: 12 }}>
      <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}>
        <View style={{ flex: 1 }}>
          <T v="strong">{order.clientName}</T>
          <T v="small" color="secondary">
            {order.reference} · {timeOf(order.createdAt)}
          </T>
        </View>
        <Badge {...PARTNER_ORDER_STATUS[part.status]} />
      </View>
      <View>
        {order.items
          .filter((i) => part.itemIds.includes(i.id))
          .map((i) => (
            <KeyValue key={i.id} label={i.name} value={`× ${i.quantity}`} />
          ))}
      </View>
      {order.notes ? <Notice>{order.notes}</Notice> : null}
      <Divider />
      <KeyValue strong label="Votre part" value={part.subtotal} />
      {part.status === 'pending' ? (
        <>
          <T v="small" color="secondary">
            Prête dans
          </T>
          <Chips
            value={delay}
            onChange={setDelay}
            options={DELAYS.map((d) => ({ value: d, label: `${d} min` }))}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              style={{ flex: 1 }}
              title="Refuser"
              kind="danger"
              loading={reject.isPending}
              onPress={() =>
                confirm(
                  'Refuser la commande',
                  'Vos articles seront retirés et le client prévenu.',
                  'Refuser',
                  () => reject.mutate(undefined),
                )
              }
            />
            <Button
              style={{ flex: 1 }}
              title="Accepter"
              loading={accept.isPending}
              onPress={() => accept.mutate(undefined)}
            />
          </View>
        </>
      ) : null}
      {part.status === 'accepted' ? (
        <Button
          title="Commencer la préparation"
          loading={prepare.isPending}
          onPress={() => prepare.mutate(undefined)}
        />
      ) : null}
      {part.status === 'preparing' ? (
        <Button
          title="Commande prête"
          kind="accent"
          loading={ready.isPending}
          onPress={() => ready.mutate(undefined)}
        />
      ) : null}
    </Card>
  );
}

export function ShopRequests({ partner }: { partner: Partner }) {
  const query = useData(['partner-orders', partner.id], (s) =>
    s.orders.listForPartner(partner.id, { pageSize: 50 }),
  );
  return (
    <Async query={query}>
      {({ results }) => {
        const items = results.flatMap((order) => {
          const part = order.partnerOrders.find((p) => p.partnerId === partner.id);
          return part ? [{ order, part }] : [];
        });
        const groups = [
          { title: 'À accepter', statuses: ['pending'] },
          { title: 'En préparation', statuses: ['accepted', 'preparing'] },
          { title: 'Prêtes pour le coursier', statuses: ['ready'] },
        ].map((g) => ({ ...g, items: items.filter((i) => g.statuses.includes(i.part.status)) }));
        if (groups.every((g) => g.items.length === 0)) {
          return (
            <Hero
              icon={ClipboardList}
              title="Aucune demande"
              text="Les nouvelles commandes arrivent ici. (Clients simulés)"
            />
          );
        }
        return groups.map((g) =>
          g.items.length ? (
            <Section key={g.title} title={`${g.title} (${g.items.length})`}>
              {g.items.map((i) => (
                <Request key={i.part.id} {...i} />
              ))}
            </Section>
          ) : null,
        );
      }}
    </Async>
  );
}
