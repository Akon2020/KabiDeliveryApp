'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import { OrderLines, orderSteps } from '@/components/order';
import {
  Async,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  KeyValue,
  PageHeader,
  Timeline,
} from '@/components/ui';
import {
  formatRdcPhone,
  getCity,
  ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
} from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

export default function AdminOrderPage() {
  const { id } = useParams<{ id: string }>();
  const allowed = useCan();
  const query = useData(['admin-order', id], (s) => s.admin.getOrder(id));
  const [cancelling, setCancelling] = useState(false);
  const cancel = useAction((s, reason: string) => s.admin.cancelOrder(id, reason), {
    success: 'Commande annulée',
    onSuccess: () => setCancelling(false),
  });
  return (
    <Can permission="admin.operations.view">
      <Async query={query}>
        {(o) => {
          const live = !['delivered', 'cancelled', 'rejected'].includes(o.status);
          return (
            <>
              <PageHeader
                title={`Commande ${o.reference}`}
                subtitle={`${o.clientName}, ${getCity(o.cityId)?.name}`}
                crumbs={[{ label: 'Commandes', href: '/admin/commandes' }, { label: o.reference }]}
                actions={
                  live && allowed('admin.operations.manage') ? (
                    <Button kind="danger" onClick={() => setCancelling(true)}>
                      Annuler la commande
                    </Button>
                  ) : undefined
                }
              />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
                <div className="flex flex-col gap-6">
                  <Card title="Suivi">
                    <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    <div className="mt-4">
                      <Timeline steps={orderSteps(o)} />
                    </div>
                  </Card>
                  <OrderLines order={o} />
                </div>
                <div className="flex flex-col gap-4">
                  <Card title="Client">
                    <KeyValue label="Nom" value={o.clientName} />
                    <KeyValue label="Téléphone" value={formatRdcPhone(o.clientPhone)} />
                    <KeyValue
                      label="Canal"
                      value={o.channel === 'web' ? 'Site web' : 'Application mobile'}
                    />
                  </Card>
                  <Card title="Paiement">
                    <KeyValue label="Moyen" value={PAYMENT_METHOD_LABELS[o.paymentMethod]} />
                    <KeyValue
                      label="Statut"
                      value={
                        <Badge tone={PAYMENT_STATUS[o.paymentStatus].tone}>
                          {PAYMENT_STATUS[o.paymentStatus].label}
                        </Badge>
                      }
                    />
                  </Card>
                  {o.delivery ? (
                    <Card title="Livraison">
                      <KeyValue label="Coursier" value={o.delivery.courierName ?? 'Non affecté'} />
                      <KeyValue label="Arrêts" value={o.delivery.stops.length} />
                      <KeyValue label="Frais" value={o.delivery.fee} />
                    </Card>
                  ) : null}
                  <Card title="Historique">
                    <ul className="flex flex-col gap-1 text-sm">
                      {o.history.map((h, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <span>{ORDER_STATUS[h.status].label}</span>
                          <span className="text-text-secondary">{exactDate(h.at)}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>
              </div>
            </>
          );
        }}
      </Async>
      <ConfirmDialog
        open={cancelling}
        onClose={() => setCancelling(false)}
        onConfirm={(r) => cancel.mutate(r)}
        loading={cancel.isPending}
        danger
        title="Annuler la commande"
        text="Le client et les commerces sont prévenus. Un paiement encaissé fait l'objet d'un remboursement."
        reasonLabel="Motif"
        confirmLabel="Annuler la commande"
      />
    </Can>
  );
}
