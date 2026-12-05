import { useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import React from 'react';
import { MapScreen } from '@/components/MapArt';
import { ContactCard } from '@/components/order';
import { Async, Badge, Button, Card, Hero, KeyValue, Screen, T } from '@/components/ui';
import { formatMoney, PAYMENT_METHOD_LABELS, RIDE_STATUS, type RideStatus } from '@/domain';
import { openSpace, useAction, useData } from '@/lib/app';

const STEP: Partial<Record<RideStatus, { title: string; action: string }>> = {
  driver_assigned: { title: 'Rejoignez le client', action: 'Je suis arrivé' },
  driver_arriving: { title: 'Le client vous attend', action: 'Démarrer la course' },
  in_progress: { title: 'En route', action: 'Terminer la course' },
};

export default function DriveScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useData(['ride', id], (s) => s.rides.get(id));
  const advance = useAction((s) => s.rides.advance(id));
  const ride = query.data;
  if (!ride) {
    return (
      <Screen title="Course">
        <Async query={query}>{() => null}</Async>
      </Screen>
    );
  }
  const step = STEP[ride.status];
  if (!step) {
    return (
      <Screen
        title={ride.reference}
        footer={<Button title="Nouvelles demandes" onPress={() => openSpace('/requests')} />}
      >
        <Hero
          icon={Check}
          title={RIDE_STATUS[ride.status].label}
          text={
            ride.status === 'completed'
              ? `${formatMoney(ride.fare)} · ${PAYMENT_METHOD_LABELS[ride.paymentMethod]}`
              : undefined
          }
        />
      </Screen>
    );
  }
  return (
    <MapScreen
      route
      pill={ride.reference}
      footer={
        <Button
          title={step.action}
          loading={advance.isPending}
          onPress={() => advance.mutate(undefined)}
        />
      }
    >
      <Badge {...RIDE_STATUS[ride.status]} />
      <T v="title">{step.title}</T>
      <ContactCard
        name={ride.clientName}
        subtitle="Client"
        phone={ride.clientPhone}
        chat={{ kind: 'client_driver', context: { kind: 'ride', id } }}
      />
      <Card>
        <KeyValue label="Départ" value={ride.pickup.line} />
        <KeyValue label="Arrivée" value={ride.destination.line} />
        <KeyValue
          strong
          label={`Tarif, ${PAYMENT_METHOD_LABELS[ride.paymentMethod]}`}
          value={ride.fare}
        />
      </Card>
      <T v="small" color="secondary">
        Le tarif annoncé au client est définitif : aucun supplément.
      </T>
    </MapScreen>
  );
}
