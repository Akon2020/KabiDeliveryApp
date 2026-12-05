'use client';

import { CalendarCheck, FileQuestion } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Async, Badge, Button, Card, cx, Notice, TextArea } from '@/components/ui';
import { formatMoney, type ServiceOffering } from '@/domain';
import { useAction, useApp, useData } from '@/lib/providers';

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

function priceOf(o: ServiceOffering) {
  if (o.pricing.kind === 'quote') return 'Sur devis';
  return `${o.pricing.kind === 'from' ? 'À partir de ' : ''}${formatMoney(o.pricing.price)}`;
}

/** Réservation d'un créneau ou demande de devis auprès d'un prestataire. */
export function BookingPanel({
  partnerId,
  partnerName,
}: {
  partnerId: string;
  partnerName: string;
}) {
  const router = useRouter();
  const { user } = useApp();
  const offerings = useData(['offerings', partnerId], (s) => s.bookings.listOfferings(partnerId));
  const [days] = useState(() =>
    Array.from({ length: 6 }, (_, i) => new Date(Date.now() + i * 86_400_000)),
  );
  const [offeringId, setOffering] = useState<string>();
  const [day, setDay] = useState(dayKey(days[0]!));
  const [time, setTime] = useState<string>();
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState('');
  const slots = useData(['slots', partnerId, day], (s) => s.bookings.listSlots(partnerId, day));
  const needLogin = () =>
    router.push(`/connexion?suite=${encodeURIComponent(window.location.pathname)}`);
  const book = useAction(
    (s) => {
      const startsAt = new Date(`${day}T${time}:00+01:00`).toISOString();
      return s.bookings.create({
        offeringId: offeringId!,
        startsAt,
        notes: notes.trim() || undefined,
      });
    },
    {
      success: 'Demande de réservation envoyée',
      onSuccess: () => router.push('/compte/reservations'),
    },
  );
  const ask = useAction(
    (s) => s.bookings.requestQuote({ partnerId, offeringId, description: quote.trim() }),
    { success: 'Demande de devis envoyée', onSuccess: () => router.push('/compte/reservations') },
  );

  return (
    <Async query={offerings}>
      {(list) => {
        const selected = list.find((o) => o.id === offeringId);
        return (
          <>
            <Card title="Prestations">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {list
                  .filter((o) => o.isActive)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={o.id === offeringId}
                      onClick={() => setOffering(o.id)}
                      className={cx(
                        'rounded-xl border p-4 text-left',
                        o.id === offeringId
                          ? 'border-teal bg-teal-50 dark:bg-teal-900'
                          : 'border-border hover:bg-surface-muted',
                      )}
                    >
                      <p className="font-medium">{o.name}</p>
                      <p className="text-sm text-text-secondary">{o.description}</p>
                      <p className="mt-2 text-sm font-semibold">{priceOf(o)}</p>
                      {o.durationMinutes ? (
                        <Badge className="mt-1">{o.durationMinutes} min</Badge>
                      ) : null}
                    </button>
                  ))}
              </div>
            </Card>
            {selected && selected.pricing.kind !== 'quote' ? (
              <Card title="Choisir un créneau">
                <div className="flex flex-wrap gap-2">
                  {days.map((d) => (
                    <button
                      key={dayKey(d)}
                      type="button"
                      aria-pressed={day === dayKey(d)}
                      onClick={() => {
                        setDay(dayKey(d));
                        setTime(undefined);
                      }}
                      className={cx(
                        'rounded-xl border px-3 py-2 text-sm',
                        day === dayKey(d) ? 'border-navy bg-navy text-white' : 'border-border',
                      )}
                    >
                      {new Intl.DateTimeFormat('fr-FR', {
                        weekday: 'short',
                        day: 'numeric',
                      }).format(d)}
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  <Async query={slots} rows={1}>
                    {(times) => (
                      <div className="flex flex-wrap gap-2">
                        {times.map((t) => (
                          <button
                            key={t.time}
                            type="button"
                            disabled={!t.available}
                            aria-pressed={time === t.time}
                            onClick={() => setTime(t.time)}
                            className={cx(
                              'rounded-lg border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through',
                              time === t.time
                                ? 'border-teal bg-teal-700 text-white'
                                : 'border-border',
                            )}
                          >
                            {t.time}
                          </button>
                        ))}
                      </div>
                    )}
                  </Async>
                </div>
                <TextArea
                  className="mt-4"
                  label="Précisions pour le prestataire (facultatif)"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <Button
                  className="mt-4"
                  icon={CalendarCheck}
                  disabled={!time}
                  loading={book.isPending}
                  onClick={() => (user?.role === 'client' ? book.mutate(undefined) : needLogin())}
                >
                  Réserver ce créneau
                </Button>
              </Card>
            ) : null}
            <Card title="Demander un devis">
              <p className="mb-3 text-sm text-text-secondary">
                Décrivez votre besoin : {partnerName} vous répond avec un prix et un délai.
              </p>
              <TextArea
                label="Votre besoin"
                rows={3}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
              />
              <Button
                className="mt-4"
                kind="secondary"
                icon={FileQuestion}
                disabled={quote.trim().length < 10}
                loading={ask.isPending}
                onClick={() => (user?.role === 'client' ? ask.mutate(undefined) : needLogin())}
              >
                Envoyer la demande de devis
              </Button>
              {user?.role !== 'client' ? (
                <div className="mt-3">
                  <Notice>
                    Connectez-vous avec un compte client pour réserver ou demander un devis.
                  </Notice>
                </div>
              ) : null}
            </Card>
          </>
        );
      }}
    </Async>
  );
}
