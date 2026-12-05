import { useLocalSearchParams } from 'expo-router';
import { CircleHelp, FileText, MapPin, Share2, X } from 'lucide-react-native';
import React from 'react';
import { Share, View } from 'react-native';
import { MapScreen } from '@/components/MapArt';
import { ContactCard } from '@/components/order';
import {
  Async,
  Button,
  Card,
  Hero,
  KeyValue,
  List,
  Row,
  Screen,
  styles,
  T,
  Timeline,
} from '@/components/ui';
import { PAYMENT_METHOD_LABELS, RIDE_STATUS, VEHICLE_KIND_LABELS, type RideStatus } from '@/domain';
import { confirm, go, openSpace, replace, useAction, useData } from '@/lib/app';
import { timeOf } from '@/lib/helpers';

const STEPS: { status: RideStatus; title: string }[] = [
  { status: 'driver_assigned', title: 'Conducteur trouvé' },
  { status: 'driver_arriving', title: 'Arrivé au point de départ' },
  { status: 'in_progress', title: 'Course en cours' },
  { status: 'completed', title: 'Arrivée à destination' },
];

export default function RideScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useData(['ride', id], (s) => s.rides.get(id));
  const cancel = useAction((s) => s.rides.cancel(id), { success: 'Course annulée' });
  const ride = query.data;
  if (!ride) {
    return (
      <Screen title="Course">
        <Async query={query}>{() => null}</Async>
      </Screen>
    );
  }
  const askCancel = () =>
    confirm('Annuler la course', 'Le conducteur sera prévenu.', 'Annuler la course', () =>
      cancel.mutate(undefined),
    );

  if (ride.status === 'cancelled' || ride.status === 'no_driver') {
    return (
      <Screen title={ride.reference}>
        <Hero
          icon={X}
          tone="warning"
          title={RIDE_STATUS[ride.status].label}
          text={
            ride.status === 'no_driver'
              ? 'Aucun conducteur ne peut vous prendre en charge pour le moment.'
              : 'Cette course a été annulée.'
          }
          action="Nouvelle course"
          onAction={() => replace('/ride')}
        />
      </Screen>
    );
  }
  if (ride.status === 'requested') {
    return (
      <MapScreen
        radar
        height={420}
        pill={ride.reference}
        footer={
          <Button
            title="Annuler la demande"
            kind="danger"
            loading={cancel.isPending}
            onPress={askCancel}
          />
        }
      >
        <T v="title" center>
          {"Recherche d'un conducteur"}
        </T>
        <T color="secondary" center>
          Votre demande est envoyée aux conducteurs disponibles autour de {ride.pickup.line}.
          (Simulation)
        </T>
        <Card>
          <KeyValue label={VEHICLE_KIND_LABELS[ride.vehicleKind].label} value={ride.fare} strong />
          <KeyValue label="Vers" value={ride.destination.line} />
        </Card>
      </MapScreen>
    );
  }
  if (ride.status === 'completed') {
    return (
      <Screen
        title={ride.reference}
        footer={
          <>
            <Button title="Noter la course" onPress={() => go(`/review/ride/${ride.id}`)} />
            <Button
              title="Retour à l'accueil"
              kind="secondary"
              onPress={() => openSpace('/home')}
            />
          </>
        }
      >
        <Hero icon={MapPin} title="Vous êtes arrivé" text={ride.destination.line} />
        <Card>
          <KeyValue label="Conducteur" value={ride.driverName ?? ''} />
          <KeyValue label="Véhicule" value={ride.vehicleLabel ?? ''} />
          <KeyValue label="Départ" value={ride.pickup.line} />
          <KeyValue label="Payé par" value={PAYMENT_METHOD_LABELS[ride.paymentMethod]} />
          <KeyValue label="Montant" value={ride.fare} strong />
        </Card>
        <List>
          <Row icon={FileText} title="Reçu PDF" onPress={() => go(`/receipt/ride/${ride.id}`)} />
          <Row
            icon={CircleHelp}
            tone="warning"
            title="Un problème ?"
            onPress={() => go(`/problem?kind=ride&id=${ride.id}`)}
          />
        </List>
      </Screen>
    );
  }
  const reached = STEPS.findIndex((s) => s.status === ride.status);
  return (
    <MapScreen
      route
      height={300}
      pill={ride.reference}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            style={{ flex: 1 }}
            title="Partager"
            icon={Share2}
            kind="secondary"
            onPress={() =>
              void Share.share({
                message: `Je suis en route vers ${ride.destination.line} avec ${ride.driverName}, ${ride.vehicleLabel}.`,
              }).catch(() => {})
            }
          />
          {ride.status !== 'in_progress' ? (
            <Button
              style={{ flex: 1 }}
              title="Annuler"
              kind="danger"
              loading={cancel.isPending}
              onPress={askCancel}
            />
          ) : null}
        </View>
      }
    >
      <View>
        <T v="small" color="link" style={styles.sectionLabel}>
          {RIDE_STATUS[ride.status].label}
        </T>
        <T v="title">
          {ride.status === 'driver_assigned'
            ? `Arrive dans ${ride.etaMinutes ?? 3} min`
            : ride.status === 'driver_arriving'
              ? 'Votre conducteur est là'
              : `En route vers ${ride.destination.line}`}
        </T>
      </View>
      <ContactCard
        name={ride.driverName ?? 'Conducteur'}
        subtitle={ride.vehicleLabel ?? ''}
        phone={ride.driverPhone}
        chat={{ kind: 'client_driver', context: { kind: 'ride', id: ride.id } }}
      />
      <Card>
        <Timeline
          steps={STEPS.map((s, i) => {
            const at = ride.history.find((h) => h.status === s.status)?.at;
            return {
              title: s.title,
              right: at ? timeOf(at) : undefined,
              state: i <= reached ? 'done' : i === reached + 1 ? 'current' : 'todo',
            };
          })}
        />
      </Card>
      <Card>
        <KeyValue label="Départ" value={ride.pickup.line} />
        <KeyValue label="Arrivée" value={ride.destination.line} />
        <KeyValue
          strong
          label={`Tarif, ${PAYMENT_METHOD_LABELS[ride.paymentMethod]}`}
          value={ride.fare}
        />
      </Card>
    </MapScreen>
  );
}
