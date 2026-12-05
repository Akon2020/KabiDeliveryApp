'use client';

import { Phone, ReceiptText, X } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Guard } from '@/components/layout/Guard';
import {
  Async,
  Badge,
  Button,
  Card,
  Divider,
  Field,
  IconTile,
  KeyValue,
  Notice,
  PageHeader,
  SimulationNote,
} from '@/components/ui';
import { formatMoney, formatRdcPhone, PAYMENT_METHOD_LABELS } from '@/domain';
import { useAction, useData, useUser } from '@/lib/providers';

function Payment() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useUser();
  const query = useData(['payment', id], async (s) => {
    const [order, wallets] = await Promise.all([s.orders.get(id), s.account.listWallets()]);
    return { order, phone: wallets.find((w) => w.method === order.paymentMethod)?.phoneNumber };
  });
  const [phone, setPhone] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [seconds, setSeconds] = useState(105);
  const started = useRef(false);
  const pay = useAction(
    (s, number: string | undefined) => s.payments.payOrder(id, { phoneNumber: number }),
    {
      silent: true,
      onSuccess: (payment) => {
        if (payment.status === 'success') router.replace(`/compte/commandes/${id}?confirmee=1`);
      },
    },
  );
  const cancel = useAction((s) => s.orders.cancel(id), {
    success: 'Commande annulée',
    onSuccess: () => router.push('/compte/commandes'),
  });
  const number = phone ?? query.data?.phone ?? user.phone;
  const { mutate } = pay;
  const launch = useCallback(() => {
    setSeconds(105);
    mutate(number);
  }, [mutate, number]);

  useEffect(() => {
    const order = query.data?.order;
    if (!order || started.current) return;
    started.current = true;
    if (order.status !== 'payment_pending') router.replace(`/compte/commandes/${id}`);
    else mutate(number);
  }, [query.data, mutate, number, router, id]);

  useEffect(() => {
    if (!pay.isPending) return;
    const timer = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [pay.isPending]);

  const failed = !pay.isPending && (pay.data?.status === 'failed' || !!pay.error);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader
        title={failed ? 'Paiement refusé' : 'Paiement en attente'}
        crumbs={[{ label: 'Panier', href: '/panier' }, { label: 'Paiement' }]}
      />
      <Async query={query}>
        {({ order }) => (
          <div className="flex flex-col gap-4">
            <Card>
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <IconTile icon={failed ? X : Phone} tone={failed ? 'danger' : 'navy'} size="lg" />
                {failed ? (
                  <>
                    <p className="font-semibold">{pay.data?.failureReason ?? pay.error?.message}</p>
                    <p className="text-sm text-text-secondary">
                      Votre commande {order.reference} reste en attente de paiement. Elle n&apos;est
                      pas encore envoyée aux commerces.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">Confirmez sur votre téléphone</p>
                    <p className="max-w-md text-sm text-text-secondary">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]} vous a envoyé une demande de
                      paiement de {formatMoney(order.total)} au {formatRdcPhone(number ?? '')}.
                      Saisissez votre code secret sur le téléphone pour valider.
                    </p>
                    {pay.isPending ? (
                      <Badge tone="warning">
                        La demande expire dans {Math.floor(seconds / 60)}:
                        {String(seconds % 60).padStart(2, '0')}
                      </Badge>
                    ) : null}
                  </>
                )}
                <SimulationNote>
                  Réponse de l&apos;opérateur simulée. Un numéro finissant par 0000 simule un refus.
                </SimulationNote>
              </div>
            </Card>
            <Card>
              <KeyValue label="Commande" value={order.reference} />
              <KeyValue label="Commerces" value={String(order.partnerOrders.length || 1)} />
              <Divider />
              <KeyValue strong label="Montant" value={order.total} />
            </Card>
            {editing ? (
              <Field
                label="Numéro mobile money"
                type="tel"
                value={phone ?? number ?? ''}
                onChange={(e) => setPhone(e.target.value)}
              />
            ) : null}
            {failed || !pay.isPending ? (
              <div className="flex flex-wrap gap-2">
                <Button onClick={launch}>
                  {failed ? 'Réessayer' : 'Payer'} avec {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </Button>
                <Button kind="secondary" onClick={() => setEditing(true)}>
                  Changer de numéro
                </Button>
                <Button
                  kind="ghost"
                  loading={cancel.isPending}
                  onClick={() => cancel.mutate(undefined)}
                >
                  Annuler la commande
                </Button>
              </div>
            ) : (
              <Notice icon={ReceiptText}>Kabi ne vous demandera jamais votre code secret.</Notice>
            )}
          </div>
        )}
      </Async>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Guard allow={(u) => u.role === 'client'}>
      <Payment />
    </Guard>
  );
}
