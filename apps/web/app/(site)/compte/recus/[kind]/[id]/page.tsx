'use client';

import { Printer } from 'lucide-react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { Async, Button, Card, Divider, KeyValue, PageHeader } from '@/components/ui';
import { formatMoney, PAYMENT_METHOD_LABELS, VEHICLE_KIND_LABELS } from '@/domain';
import { exactDate } from '@/lib/format';
import { useData, useUser } from '@/lib/providers';

/** Reçu imprimable : l'impression du navigateur permet aussi l'enregistrement en PDF. */
export default function ReceiptPage() {
  const { kind, id } = useParams<{ kind: string; id: string }>();
  const user = useUser();
  const query = useData(['receipt', kind, id], async (s) =>
    kind === 'trajet'
      ? { ride: await s.rides.get(id), order: null }
      : { order: await s.orders.get(id), ride: null },
  );
  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Reçu"
          crumbs={[{ label: 'Commandes', href: '/compte/commandes' }, { label: 'Reçu' }]}
          actions={
            <Button icon={Printer} onClick={() => window.print()}>
              Imprimer ou enregistrer en PDF
            </Button>
          }
        />
      </div>
      <Async query={query}>
        {({ order, ride }) => {
          const reference = order?.reference ?? ride?.reference ?? '';
          const date =
            order?.history.find((h) => h.status === 'delivered')?.at ??
            ride?.createdAt ??
            order?.createdAt ??
            '';
          return (
            <Card className="mx-auto max-w-2xl print:border-0 print:shadow-none">
              <div className="flex items-start justify-between gap-4">
                <Image src="/logo-navy.png" alt="Kabi Delivery" width={110} height={56} />
                <div className="text-right text-sm">
                  <p className="font-semibold">Reçu {reference}</p>
                  <p className="text-text-secondary">{exactDate(date)}</p>
                </div>
              </div>
              <Divider />
              <KeyValue label="Client" value={`${user.firstName} ${user.lastName}`} />
              {order ? (
                <>
                  {order.items.map((i) => (
                    <KeyValue
                      key={i.id}
                      label={`${i.quantity} x ${i.name}`}
                      value={formatMoney(i.unitPrice.amount * i.quantity)}
                    />
                  ))}
                  {order.parcel ? (
                    <KeyValue label="Envoi de colis" value={order.parcel.description} />
                  ) : null}
                  <Divider />
                  <KeyValue label="Sous-total" value={order.subtotal} />
                  <KeyValue label="Livraison" value={order.deliveryFee} />
                  <KeyValue strong label="Total payé" value={order.total} />
                  <KeyValue
                    label="Moyen de paiement"
                    value={PAYMENT_METHOD_LABELS[order.paymentMethod]}
                  />
                </>
              ) : ride ? (
                <>
                  <KeyValue
                    label="Trajet"
                    value={`${ride.pickup.line} vers ${ride.destination.line}`}
                  />
                  <KeyValue label="Véhicule" value={VEHICLE_KIND_LABELS[ride.vehicleKind].label} />
                  <KeyValue label="Conducteur" value={ride.driverName ?? ''} />
                  <Divider />
                  <KeyValue strong label="Total payé" value={ride.fare} />
                  <KeyValue
                    label="Moyen de paiement"
                    value={PAYMENT_METHOD_LABELS[ride.paymentMethod]}
                  />
                </>
              ) : null}
              <Divider />
              <p className="text-xs text-text-secondary">
                Document de démonstration, sans valeur comptable. Montants en francs congolais.
              </p>
            </Card>
          );
        }}
      </Async>
    </>
  );
}
