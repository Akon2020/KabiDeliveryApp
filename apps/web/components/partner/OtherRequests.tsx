'use client';

import { Bike, CalendarDays, Car, FileQuestion } from 'lucide-react';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  KeyValue,
  Notice,
  SimulationNote,
  TextArea,
} from '@/components/ui';
import { DEMO_OTP } from '@/data';
import {
  BOOKING_STATUS,
  DELIVERY_STATUS,
  formatMoney,
  formatRdcPhone,
  RIDE_STATUS,
  VEHICLE_KIND_LABELS,
  type Booking,
  type BookingStatus,
  type Delivery,
  type Partner,
  type QuoteRequest,
  type Ride,
} from '@/domain';
import { dayOf, timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

/* Prestataires : rendez-vous et devis */

function BookingCard({ booking }: { booking: Booking }) {
  const set = useAction((s, status: BookingStatus) => s.bookings.setStatus(booking.id, status), {
    success: 'Rendez-vous mis à jour',
  });
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{booking.serviceName}</p>
          <p className="text-sm text-text-secondary">
            {booking.clientName}, {dayOf(booking.startsAt)} à {timeOf(booking.startsAt)}
          </p>
        </div>
        <Badge tone={BOOKING_STATUS[booking.status].tone}>
          {BOOKING_STATUS[booking.status].label}
        </Badge>
      </div>
      {booking.notes ? <p className="mt-2 text-sm">{booking.notes}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {booking.status === 'requested' ? (
          <>
            <Button size="sm" onClick={() => set.mutate('confirmed')}>
              Confirmer
            </Button>
            <Button size="sm" kind="secondary" onClick={() => set.mutate('cancelled')}>
              Refuser
            </Button>
          </>
        ) : null}
        {booking.status === 'confirmed' ? (
          <>
            <Button size="sm" kind="teal" onClick={() => set.mutate('completed')}>
              Prestation réalisée
            </Button>
            <Button size="sm" kind="secondary" onClick={() => set.mutate('no_show')}>
              Client absent
            </Button>
          </>
        ) : null}
      </div>
    </Card>
  );
}

function QuoteCard({ quote }: { quote: QuoteRequest }) {
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const answer = useAction((s) => s.bookings.answerQuote(quote.id, Number(price), message.trim()), {
    success: 'Devis envoyé',
  });
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">{quote.clientName}</p>
        <Badge tone={quote.status === 'requested' ? 'warning' : 'success'}>
          {quote.status === 'requested' ? 'À chiffrer' : 'Devis envoyé'}
        </Badge>
      </div>
      <p className="mt-2 text-sm">{quote.description}</p>
      {quote.answer ? (
        <p className="mt-2 text-sm text-text-secondary">
          {formatMoney(quote.answer.price)}, {quote.answer.message}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
          <Field
            label="Prix (FC)"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
          />
          <TextArea
            label="Message"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Button
            className="sm:col-span-2 sm:justify-self-start"
            disabled={!Number(price) || message.trim().length < 3}
            loading={answer.isPending}
            onClick={() => answer.mutate(undefined)}
          >
            Envoyer le devis
          </Button>
        </div>
      )}
    </Card>
  );
}

export function BookingRequests() {
  const query = useData(['partner-bookings'], (s) => s.bookings.listForPartner());
  return (
    <Async query={query}>
      {({ bookings, quotes }) => (
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="mb-3 font-semibold">Rendez-vous ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <Card>
                <EmptyState icon={CalendarDays} title="Aucun rendez-vous" />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {bookings.map((b) => (
                  <BookingCard key={b.id} booking={b} />
                ))}
              </div>
            )}
          </section>
          <section>
            <h2 className="mb-3 font-semibold">Demandes de devis ({quotes.length})</h2>
            {quotes.length === 0 ? (
              <Card>
                <EmptyState icon={FileQuestion} title="Aucune demande de devis" />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {quotes.map((q) => (
                  <QuoteCard key={q.id} quote={q} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </Async>
  );
}

/* Conducteurs : courses */

const NEXT_STEP: Partial<Record<Ride['status'], string>> = {
  driver_assigned: 'Je pars vers le client',
  driver_arriving: 'Client à bord, démarrer',
  in_progress: 'Terminer la course',
};

function RideCard({ ride, open }: { ride: Ride; open?: boolean }) {
  const accept = useAction((s) => s.rides.accept(ride.id), { success: 'Course acceptée' });
  const advance = useAction((s) => s.rides.advance(ride.id));
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {VEHICLE_KIND_LABELS[ride.vehicleKind].label}, {formatMoney(ride.fare)}
          </p>
          <p className="text-sm text-text-secondary">
            {ride.clientName}, {formatRdcPhone(ride.clientPhone)}
          </p>
        </div>
        <Badge tone={RIDE_STATUS[ride.status].tone}>{RIDE_STATUS[ride.status].label}</Badge>
      </div>
      <KeyValue label="Départ" value={ride.pickup.line} />
      <KeyValue label="Destination" value={ride.destination.line} />
      {open ? (
        <Button
          className="mt-3"
          loading={accept.isPending}
          onClick={() => accept.mutate(undefined)}
        >
          Accepter la course
        </Button>
      ) : NEXT_STEP[ride.status] ? (
        <Button
          className="mt-3"
          kind="teal"
          loading={advance.isPending}
          onClick={() => advance.mutate(undefined)}
        >
          {NEXT_STEP[ride.status]}
        </Button>
      ) : null}
    </Card>
  );
}

export function RideRequests({ partner }: { partner: Partner }) {
  const query = useData(['ride-requests'], async (s) => {
    const [open, mine] = await Promise.all([s.rides.listRequests(), s.rides.listForDriver()]);
    return { open, mine };
  });
  return (
    <div className="flex flex-col gap-4">
      {!partner.isAvailable ? (
        <Notice tone="warning">
          Vous êtes hors ligne : passez Disponible dans les paramètres pour recevoir des demandes.
        </Notice>
      ) : null}
      <Async query={query}>
        {({ open, mine }) => {
          const current = mine.filter(
            (r) => !['completed', 'cancelled', 'no_driver'].includes(r.status),
          );
          return (
            <div className="flex flex-col gap-6">
              <section>
                <h2 className="mb-3 font-semibold">Demandes ouvertes ({open.length})</h2>
                {open.length === 0 ? (
                  <Card>
                    <EmptyState
                      icon={Car}
                      title="Aucune demande"
                      text="Une demande simulée arrive dans quelques instants."
                    />
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {open.map((r) => (
                      <RideCard key={r.id} ride={r} open />
                    ))}
                  </div>
                )}
              </section>
              {current.length ? (
                <section>
                  <h2 className="mb-3 font-semibold">Courses en cours</h2>
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {current.map((r) => (
                      <RideCard key={r.id} ride={r} />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          );
        }}
      </Async>
    </div>
  );
}

/* Coursiers : livraisons */

function DeliveryCard({
  delivery,
  partner,
  open,
}: {
  delivery: Delivery;
  partner: Partner;
  open?: boolean;
}) {
  const [pin, setPin] = useState('');
  const accept = useAction((s) => s.orders.acceptDelivery(delivery.id, partner.id), {
    success: 'Livraison acceptée',
  });
  const pickup = useAction((s) => s.orders.confirmPickup(delivery.id), {
    success: 'Enlèvement confirmé',
  });
  const complete = useAction((s) => s.orders.completeDelivery(delivery.id, { pin }), {
    success: 'Livraison terminée',
  });
  const allPicked = delivery.stops.every((s) => s.pickedUpAt);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">
          {delivery.stops.length} arrêt{delivery.stops.length > 1 ? 's' : ''},{' '}
          {formatMoney(delivery.fee)}
        </p>
        <Badge tone={DELIVERY_STATUS[delivery.status].tone}>
          {DELIVERY_STATUS[delivery.status].label}
        </Badge>
      </div>
      <ol className="mt-2 flex flex-col gap-1 text-sm">
        {delivery.stops.map((s, i) => (
          <li key={i} className={s.pickedUpAt ? 'text-text-secondary line-through' : ''}>
            Enlèvement {i + 1} : {s.address.label ?? s.address.line}
          </li>
        ))}
        <li className="font-medium">Livraison : {delivery.dropoff.line}</li>
      </ol>
      {open ? (
        <Button
          className="mt-3"
          loading={accept.isPending}
          onClick={() => accept.mutate(undefined)}
        >
          Accepter la livraison
        </Button>
      ) : delivery.status === 'accepted' || (delivery.status === 'picked_up' && !allPicked) ? (
        <Button
          className="mt-3"
          kind="teal"
          loading={pickup.isPending}
          onClick={() => pickup.mutate(undefined)}
        >
          Confirmer l&apos;enlèvement
        </Button>
      ) : ['picked_up', 'in_transit'].includes(delivery.status) ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Field
            label="Code de remise du client"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          />
          <Button
            disabled={pin.length !== 4}
            loading={complete.isPending}
            onClick={() => complete.mutate(undefined)}
          >
            Valider la remise
          </Button>
          <div className="w-full">
            <SimulationNote>Les clients simulés donnent le code {DEMO_OTP}.</SimulationNote>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export function DeliveryRequests({ partner }: { partner: Partner }) {
  const query = useData(['deliveries', partner.id], async (s) => {
    const [open, mine] = await Promise.all([
      s.orders.listAvailableDeliveries(partner.cityId),
      s.orders.listCourierDeliveries(partner.id),
    ]);
    return { open, mine: mine.filter((d) => !['delivered', 'failed'].includes(d.status)) };
  });
  return (
    <Async query={query}>
      {({ open, mine }) => (
        <div className="flex flex-col gap-6">
          {mine.length ? (
            <section>
              <h2 className="mb-3 font-semibold">Mes livraisons en cours</h2>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {mine.map((d) => (
                  <DeliveryCard key={d.id} delivery={d} partner={partner} />
                ))}
              </div>
            </section>
          ) : null}
          <section>
            <h2 className="mb-3 font-semibold">Livraisons disponibles ({open.length})</h2>
            {open.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Bike}
                  title="Aucune livraison disponible"
                  text="Les livraisons de votre ville arrivent ici (clients simulés)."
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {open.map((d) => (
                  <DeliveryCard key={d.id} delivery={d} partner={partner} open />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </Async>
  );
}
