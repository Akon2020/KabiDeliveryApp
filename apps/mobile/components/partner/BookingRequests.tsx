import { Calendar } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Async, Badge, Button, Card, Field, Hero, KeyValue, Section, T } from '@/components/ui';
import { BOOKING_STATUS, type Booking, type BookingStatus, type QuoteRequest } from '@/domain';
import { useAction, useData } from '@/lib/app';
import { dayOf, timeOf } from '@/lib/helpers';

function BookingCard({ booking }: { booking: Booking }) {
  const set = useAction((s, status: BookingStatus) => s.bookings.setStatus(booking.id, status));
  const button = (title: string, status: BookingStatus, kind: 'primary' | 'danger') => (
    <Button
      style={{ flex: 1 }}
      title={title}
      kind={kind}
      disabled={set.isPending}
      onPress={() => set.mutate(status)}
    />
  );
  return (
    <Card style={{ gap: 10 }}>
      <Badge {...BOOKING_STATUS[booking.status]} />
      <T v="strong">{booking.serviceName}</T>
      <T v="small" color="secondary">
        {booking.clientName} · {dayOf(booking.startsAt)} à {timeOf(booking.startsAt)}
      </T>
      {booking.notes ? <T v="small">{booking.notes}</T> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {booking.status === 'requested' ? (
          <>
            {button('Refuser', 'cancelled', 'danger')}
            {button('Confirmer', 'confirmed', 'primary')}
          </>
        ) : null}
        {booking.status === 'confirmed' ? (
          <>
            {button('Client absent', 'no_show', 'danger')}
            {button('Terminé', 'completed', 'primary')}
          </>
        ) : null}
      </View>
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
    <Card style={{ gap: 10 }}>
      <T v="strong">{quote.clientName}</T>
      <T>{quote.description}</T>
      {quote.answer ? (
        <KeyValue strong label="Votre prix" value={quote.answer.price} />
      ) : (
        <>
          <Field
            label="Prix en FC"
            keyboardType="number-pad"
            value={price}
            onChangeText={(v) => setPrice(v.replace(/\D/g, ''))}
          />
          <Field label="Message" value={message} onChangeText={setMessage} maxLength={300} />
          <Button
            title="Envoyer le devis"
            disabled={!Number(price) || message.trim().length < 3}
            loading={answer.isPending}
            onPress={() => answer.mutate(undefined)}
          />
        </>
      )}
    </Card>
  );
}

export function BookingRequests() {
  const query = useData(['partner-bookings'], (s) => s.bookings.listForPartner());
  return (
    <Async query={query}>
      {({ bookings, quotes }) => {
        const open = bookings.filter((b) => ['requested', 'confirmed'].includes(b.status));
        const pending = quotes.filter((q) => q.status === 'requested');
        if (open.length + pending.length === 0) {
          return (
            <Hero icon={Calendar} title="Aucune demande" text="Vos rendez-vous arrivent ici." />
          );
        }
        return (
          <>
            {open.length ? (
              <Section title="Rendez-vous">
                {open.map((b) => (
                  <BookingCard key={b.id} booking={b} />
                ))}
              </Section>
            ) : null}
            {pending.length ? (
              <Section title="Demandes de devis">
                {pending.map((q) => (
                  <QuoteCard key={q.id} quote={q} />
                ))}
              </Section>
            ) : null}
          </>
        );
      }}
    </Async>
  );
}
