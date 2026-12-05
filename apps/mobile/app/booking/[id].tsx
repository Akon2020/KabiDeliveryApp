import { useLocalSearchParams } from 'expo-router';
import { Calendar, FileText, MessageSquare, Star } from 'lucide-react-native';
import React from 'react';
import { Async, Badge, Button, Card, Hero, KeyValue, List, Row, Screen } from '@/components/ui';
import { BOOKING_STATUS } from '@/domain';
import { confirm, go, useAction, useData } from '@/lib/app';
import { dayOf, timeOf } from '@/lib/helpers';

export default function BookingScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useData(['bookings'], (s) => s.bookings.listMine());
  const cancel = useAction((s) => s.bookings.setStatus(id, 'cancelled'), {
    success: 'Rendez-vous annulé',
  });
  const chat = useAction(
    (s) =>
      s.engagement.openConversation({ kind: 'client_merchant', context: { kind: 'booking', id } }),
    { onSuccess: (c) => go(`/chat/${c.id}`) },
  );
  return (
    <Screen title="Rendez-vous">
      <Async query={query}>
        {(all) => {
          const booking = all.find((b) => b.id === id);
          if (!booking) return <Hero icon={Calendar} title="Rendez-vous introuvable" />;
          return (
            <>
              <Hero
                icon={Calendar}
                title={booking.serviceName}
                text={`${dayOf(booking.startsAt)} à ${timeOf(booking.startsAt)}`}
              />
              <Card style={{ gap: 4 }}>
                <Badge {...BOOKING_STATUS[booking.status]} />
                <KeyValue label="Prestataire" value={booking.partnerName} />
                {booking.notes ? <KeyValue label="Précisions" value={booking.notes} /> : null}
              </Card>
              <List>
                <Row
                  icon={MessageSquare}
                  title="Écrire au prestataire"
                  onPress={() => chat.mutate(undefined)}
                />
                <Row
                  icon={FileText}
                  title="Mes devis"
                  subtitle="Demandes et réponses"
                  onPress={() => go('/quotes')}
                />
              </List>
              {booking.status === 'completed' ? (
                <Button
                  title="Donner mon avis"
                  icon={Star}
                  onPress={() => go(`/review/booking/${id}`)}
                />
              ) : null}
              {['requested', 'confirmed'].includes(booking.status) ? (
                <Button
                  title="Annuler le rendez-vous"
                  kind="danger"
                  loading={cancel.isPending}
                  onPress={() =>
                    confirm(
                      'Annuler le rendez-vous',
                      'Le prestataire sera prévenu.',
                      'Annuler le rendez-vous',
                      () => cancel.mutate(undefined),
                    )
                  }
                />
              ) : null}
            </>
          );
        }}
      </Async>
    </Screen>
  );
}
