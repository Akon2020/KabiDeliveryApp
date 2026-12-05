'use client';

import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  ConfirmDialog,
  Divider,
  EmptyState,
  KeyValue,
  Notice,
} from '@/components/ui';
import {
  PARTNER_ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
  type Order,
  type Partner,
  type PartnerOrder,
} from '@/domain';
import { timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const DELAYS = ['10', '20', '30', '45'];

export function PartnerOrderCard({ order, part }: { order: Order; part: PartnerOrder }) {
  const [delay, setDelay] = useState('20');
  const [rejecting, setRejecting] = useState(false);
  const accept = useAction(
    (s) => s.orders.acceptPartnerOrder(part.id, { readyInMinutes: Number(delay) }),
    { success: 'Commande acceptée' },
  );
  const reject = useAction((s, reason: string) => s.orders.rejectPartnerOrder(part.id, reason), {
    success: 'Commande refusée',
    onSuccess: () => setRejecting(false),
  });
  const prepare = useAction((s) => s.orders.startPreparation(part.id));
  const ready = useAction((s) => s.orders.markReady(part.id), {
    success: 'Commande prête pour le coursier',
  });
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{order.reference}</p>
          <p className="text-sm text-text-secondary">
            {order.clientName}, {PAYMENT_METHOD_LABELS[order.paymentMethod]}, reçue à{' '}
            {timeOf(order.createdAt)}
          </p>
        </div>
        <Badge tone={PARTNER_ORDER_STATUS[part.status].tone}>
          {PARTNER_ORDER_STATUS[part.status].label}
        </Badge>
      </div>
      <div className="mt-3">
        {order.items
          .filter((i) => part.itemIds.includes(i.id))
          .map((i) => (
            <KeyValue
              key={i.id}
              label={`${i.quantity} x ${i.name}`}
              value={{ amount: i.unitPrice.amount * i.quantity, currency: 'CDF' }}
            />
          ))}
      </div>
      {order.notes ? (
        <div className="mt-2">
          <Notice>{order.notes}</Notice>
        </div>
      ) : null}
      {part.readyAt ? (
        <p className="mt-2 text-sm text-text-secondary">
          Retrait confirmé à {timeOf(part.readyAt)}
        </p>
      ) : null}
      <Divider />
      <KeyValue strong label="Votre part" value={part.subtotal} />
      {part.status === 'pending' ? (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-text-secondary">Prête dans</span>
            <Chips
              label="Délai de préparation"
              value={delay}
              onChange={setDelay}
              options={DELAYS.map((d) => ({ value: d, label: `${d} min` }))}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button kind="secondary" className="text-danger" onClick={() => setRejecting(true)}>
              Refuser la commande
            </Button>
            <Button loading={accept.isPending} onClick={() => accept.mutate(undefined)}>
              Accepter toute la commande
            </Button>
          </div>
        </div>
      ) : null}
      {part.status === 'accepted' ? (
        <Button
          className="mt-3"
          loading={prepare.isPending}
          onClick={() => prepare.mutate(undefined)}
        >
          Commencer la préparation
        </Button>
      ) : null}
      {part.status === 'preparing' ? (
        <Button
          className="mt-3"
          kind="teal"
          loading={ready.isPending}
          onClick={() => ready.mutate(undefined)}
        >
          Commande prête
        </Button>
      ) : null}
      <ConfirmDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        onConfirm={(reason) => reject.mutate(reason)}
        loading={reject.isPending}
        danger
        title="Refuser la commande"
        text="Vos articles sont retirés de la commande et le client est prévenu."
        reasonLabel="Motif du refus"
        confirmLabel="Refuser"
      />
    </Card>
  );
}

export function ShopRequests({ partner, limit }: { partner: Partner; limit?: number }) {
  const query = useData(['partner-orders', partner.id], (s) =>
    s.orders.listForPartner(partner.id, { pageSize: 100 }),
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
            <Card>
              <EmptyState
                icon={ClipboardList}
                title="Aucune demande en cours"
                text="Les nouvelles commandes arrivent ici (clients simulés)."
              />
            </Card>
          );
        }
        return (
          <div className="flex flex-col gap-6">
            {groups.map((g) =>
              g.items.length ? (
                <section key={g.title}>
                  <h2 className="mb-3 font-semibold">
                    {g.title} ({g.items.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {g.items.slice(0, limit).map((i) => (
                      <PartnerOrderCard key={i.part.id} {...i} />
                    ))}
                  </div>
                </section>
              ) : null,
            )}
          </div>
        );
      }}
    </Async>
  );
}
