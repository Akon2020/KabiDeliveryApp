'use client';

import { Check, FileText, MessageSquare, Phone, RotateCcw, Star } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { OrderLines, orderSteps, PinCard } from '@/components/order';
import { ReviewDialog } from '@/components/ReviewDialog';
import {
  Async,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  KeyValue,
  Notice,
  PageHeader,
  SimulationNote,
  Timeline,
} from '@/components/ui';
import {
  CLIENT_CANCELLABLE_ORDER_STATUSES,
  formatRdcPhone,
  ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
} from '@/domain';
import { cart } from '@/lib/cart';
import { exactDate, orderTitle } from '@/lib/format';
import { useAction, useApp, useData, useServices } from '@/lib/providers';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const confirmed = useSearchParams().get('confirmee') === '1';
  const router = useRouter();
  const services = useServices();
  const { showToast } = useApp();
  const query = useData(['order', id], (s) => s.orders.get(id));
  const [cancelling, setCancelling] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const cancel = useAction((s) => s.orders.cancel(id), {
    success: 'Commande annulée',
    onSuccess: () => setCancelling(false),
  });
  const chat = useAction(
    (s, kind: 'client_merchant' | 'client_courier') =>
      s.engagement.openConversation({ kind, context: { kind: 'order', id } }),
    { onSuccess: (c) => router.push(`/compte/messages?c=${c.id}`) },
  );

  const reorder = async () => {
    const order = query.data;
    if (!order) return;
    let added = 0;
    for (const item of order.items) {
      const product = item.productId
        ? await services.catalog.getProduct(item.productId).catch(() => null)
        : null;
      if (product?.status !== 'available') continue;
      const shop = order.partnerOrders.find((po) => po.partnerId === item.partnerId);
      cart.setQuantity(product, shop?.partnerName ?? '', order.cityId, item.quantity);
      added += 1;
    }
    showToast(
      added ? `${added} article(s) ajouté(s) au panier` : 'Ces articles ne sont plus disponibles',
      added ? 'success' : 'error',
    );
    if (added) router.push('/panier');
  };

  return (
    <Async query={query}>
      {(order) => {
        const meta = ORDER_STATUS[order.status];
        const delivered = order.status === 'delivered';
        const live = !['delivered', 'cancelled', 'rejected'].includes(order.status);
        return (
          <>
            <PageHeader
              title={`${order.kind === 'parcel' ? 'Colis' : 'Commande'} ${order.reference}`}
              subtitle={orderTitle(order)}
              crumbs={[
                { label: 'Commandes', href: '/compte/commandes' },
                { label: order.reference },
              ]}
              actions={
                <>
                  {order.status === 'payment_pending' ? (
                    <Button href={`/paiement/${order.id}`}>Payer</Button>
                  ) : null}
                  {delivered ? (
                    <Button
                      kind="secondary"
                      icon={FileText}
                      href={`/compte/recus/commande/${order.id}`}
                    >
                      Reçu
                    </Button>
                  ) : null}
                  {order.items.length > 0 && !live ? (
                    <Button kind="secondary" icon={RotateCcw} onClick={() => void reorder()}>
                      Recommander
                    </Button>
                  ) : null}
                </>
              }
            />
            {confirmed && live ? (
              <div className="mb-4">
                <Notice tone="success" icon={Check}>
                  Commande envoyée.{' '}
                  {order.partnerOrders.length > 1 ? 'Chaque commerce' : 'Le commerce'} confirme sa
                  part ; vous suivez chaque étape ici.
                </Notice>
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
              <div className="flex flex-col gap-6">
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-text-secondary">Statut</p>
                      <p className="text-xl font-semibold">{meta.label}</p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  {order.status === 'rejected' ? (
                    <p className="mt-3 text-sm text-text-secondary">
                      Le commerce ne peut pas préparer votre commande.
                      {order.paymentMethod !== 'cash' ? ' Votre paiement est remboursé.' : ''}
                    </p>
                  ) : null}
                  {live ? (
                    <div className="mt-5">
                      <Timeline steps={orderSteps(order)} />
                    </div>
                  ) : null}
                  {live ? (
                    <div className="mt-4">
                      <SimulationNote>
                        Commerces et coursiers simulés : les étapes avancent toutes seules.
                      </SimulationNote>
                    </div>
                  ) : null}
                </Card>
                {live ? <PinCard pin={order.deliveryPin} /> : null}
                <OrderLines order={order} />
              </div>
              <div className="flex flex-col gap-4">
                {order.delivery?.courierName ? (
                  <Card title="Coursier">
                    <p className="font-medium">{order.delivery.courierName}</p>
                    {order.delivery.courierPhone ? (
                      <a
                        href={`tel:${order.delivery.courierPhone}`}
                        className="mt-1 flex items-center gap-2 text-sm text-link"
                      >
                        <Phone className="size-4" aria-hidden />
                        {formatRdcPhone(order.delivery.courierPhone)}
                      </a>
                    ) : null}
                    {live ? (
                      <Button
                        className="mt-3"
                        size="sm"
                        kind="secondary"
                        icon={MessageSquare}
                        onClick={() => chat.mutate('client_courier')}
                      >
                        Écrire au coursier
                      </Button>
                    ) : null}
                  </Card>
                ) : null}
                <Card title="Paiement">
                  <KeyValue label="Moyen" value={PAYMENT_METHOD_LABELS[order.paymentMethod]} />
                  <KeyValue
                    label="Statut"
                    value={
                      <Badge tone={PAYMENT_STATUS[order.paymentStatus].tone}>
                        {PAYMENT_STATUS[order.paymentStatus].label}
                      </Badge>
                    }
                  />
                  <KeyValue label="Passée le" value={exactDate(order.createdAt)} />
                  <KeyValue
                    label="Canal"
                    value={order.channel === 'web' ? 'Site web' : 'Application mobile'}
                  />
                </Card>
                <Card title="Actions">
                  <div className="flex flex-col gap-2">
                    {order.partnerOrders.length > 0 ? (
                      <Button
                        kind="secondary"
                        icon={MessageSquare}
                        onClick={() => chat.mutate('client_merchant')}
                      >
                        Écrire au commerce
                      </Button>
                    ) : null}
                    {delivered ? (
                      <Button icon={Star} onClick={() => setReviewing(true)}>
                        Donner mon avis
                      </Button>
                    ) : null}
                    {CLIENT_CANCELLABLE_ORDER_STATUSES.includes(order.status) ? (
                      <Button kind="danger" onClick={() => setCancelling(true)}>
                        Annuler la commande
                      </Button>
                    ) : live ? (
                      <p className="text-xs text-text-secondary">
                        La préparation a commencé : l&apos;annulation n&apos;est plus possible.
                        Contactez le support en cas de problème.
                      </p>
                    ) : null}
                    <Button kind="ghost" href="/aide">
                      Signaler un problème
                    </Button>
                  </div>
                </Card>
              </div>
            </div>
            <ConfirmDialog
              open={cancelling}
              onClose={() => setCancelling(false)}
              onConfirm={() => cancel.mutate(undefined)}
              loading={cancel.isPending}
              danger
              title="Annuler la commande"
              text="La préparation n'a pas commencé : l'annulation est possible."
              confirmLabel="Annuler la commande"
            />
            <ReviewDialog
              open={reviewing}
              onClose={() => setReviewing(false)}
              transaction={{ kind: 'order', id: order.id }}
              title={`Votre avis sur ${orderTitle(order)}`}
            />
          </>
        );
      }}
    </Async>
  );
}
