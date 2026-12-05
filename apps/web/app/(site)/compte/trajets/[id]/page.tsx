'use client';

import { FileText, Star } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ReviewDialog } from '@/components/ReviewDialog';
import {
  Async,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  KeyValue,
  PageHeader,
  SimulationNote,
  Timeline,
} from '@/components/ui';
import {
  canTransition,
  formatRdcPhone,
  PAYMENT_METHOD_LABELS,
  RIDE_STATUS,
  RIDE_TRANSITIONS,
  VEHICLE_KIND_LABELS,
} from '@/domain';
import { exactDate, timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const STEPS = [
  { status: 'requested', label: 'Demande envoyée' },
  { status: 'driver_assigned', label: 'Conducteur attribué' },
  { status: 'driver_arriving', label: 'Conducteur en approche' },
  { status: 'in_progress', label: 'Trajet en cours' },
  { status: 'completed', label: 'Arrivé à destination' },
] as const;

export default function RideDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [reviewing, setReviewing] = useState(false);
  const query = useData(['ride', id], (s) => s.rides.get(id));
  const [cancelling, setCancelling] = useState(false);
  const cancel = useAction((s) => s.rides.cancel(id), {
    success: 'Course annulée',
    onSuccess: () => setCancelling(false),
  });
  return (
    <Async query={query}>
      {(ride) => (
        <>
          <PageHeader
            title={`Trajet ${ride.reference}`}
            subtitle={`${VEHICLE_KIND_LABELS[ride.vehicleKind].label}, ${exactDate(ride.createdAt)}`}
            crumbs={[
              { label: 'Trajets', href: '/compte/commandes?vue=trajets' },
              { label: ride.reference },
            ]}
            actions={
              ride.status === 'completed' ? (
                <>
                  <Button kind="secondary" icon={FileText} href={`/compte/recus/trajet/${ride.id}`}>
                    Reçu
                  </Button>
                  <Button icon={Star} onClick={() => setReviewing(true)}>
                    Donner mon avis
                  </Button>
                </>
              ) : canTransition(RIDE_TRANSITIONS, ride.status, 'cancelled') ? (
                <Button kind="danger" onClick={() => setCancelling(true)}>
                  Annuler la course
                </Button>
              ) : undefined
            }
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Déroulé">
              <Badge tone={RIDE_STATUS[ride.status].tone}>{RIDE_STATUS[ride.status].label}</Badge>
              <div className="mt-4">
                <Timeline
                  steps={STEPS.map((s) => {
                    const at = ride.history.find((h) => h.status === s.status)?.at;
                    return { label: s.label, at: at ? timeOf(at) : undefined, done: !!at };
                  })}
                />
              </div>
            </Card>
            <Card title="Détails">
              <KeyValue label="Départ" value={ride.pickup.line} />
              <KeyValue label="Destination" value={ride.destination.line} />
              <KeyValue label="Conducteur" value={ride.driverName ?? 'Non attribué'} />
              {ride.driverPhone ? (
                <KeyValue label="Téléphone" value={formatRdcPhone(ride.driverPhone)} />
              ) : null}
              {ride.vehicleLabel ? <KeyValue label="Véhicule" value={ride.vehicleLabel} /> : null}
              <KeyValue label="Paiement" value={PAYMENT_METHOD_LABELS[ride.paymentMethod]} />
              <KeyValue strong label="Tarif" value={ride.fare} />
            </Card>
          </div>
          {['requested', 'driver_assigned', 'driver_arriving', 'in_progress'].includes(
            ride.status,
          ) ? (
            <div className="mt-4">
              <SimulationNote>
                Le conducteur et son trajet sont simulés pour la démonstration.
              </SimulationNote>
            </div>
          ) : null}
          <ConfirmDialog
            open={cancelling}
            onClose={() => setCancelling(false)}
            onConfirm={() => cancel.mutate(undefined)}
            loading={cancel.isPending}
            danger
            title="Annuler la course"
            text="Le conducteur est prévenu. Aucun frais n'est demandé en démonstration."
            confirmLabel="Annuler la course"
          />
          <ReviewDialog
            open={reviewing}
            onClose={() => setReviewing(false)}
            transaction={{ kind: 'ride', id: ride.id }}
            title="Votre avis sur le trajet"
          />
        </>
      )}
    </Async>
  );
}
