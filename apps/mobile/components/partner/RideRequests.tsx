import { Car } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Async, Badge, Button, Card, Hero, KeyValue, styles, T } from '@/components/ui';
import { formatMoney, PAYMENT_METHOD_LABELS, RIDE_STATUS, type Partner, type Ride } from '@/domain';
import { go, useAction, useData } from '@/lib/app';
import { useTheme } from '@/lib/theme';

/** Délai de démonstration : la valeur contractuelle est à compléter dans les Conditions. */
const DEMO_SECONDS = 30;

function RideOffer({ ride, onSkip }: { ride: Ride; onSkip: () => void }) {
  const theme = useTheme();
  const [left, setLeft] = useState(DEMO_SECONDS);
  useEffect(() => {
    if (left <= 0) {
      onSkip();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, onSkip]);
  const accept = useAction((s) => s.rides.accept(ride.id), {
    onSuccess: () => go(`/drive/${ride.id}`),
  });
  const white = { color: theme.onPrimary };
  return (
    <Card style={{ backgroundColor: theme.primary, gap: 14, paddingVertical: 22 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T v="strong" style={white}>
          Nouvelle course
        </T>
        <T v="heading" style={white} accessibilityLabel={`${left} secondes pour répondre`}>
          {left} s
        </T>
      </View>
      <T v="display" style={white}>
        {formatMoney(ride.fare)}
      </T>
      <View>
        <T v="small" style={white}>
          Départ : {ride.pickup.line}
        </T>
        <T v="small" style={white}>
          Arrivée : {ride.destination.line}
        </T>
        <T v="small" style={white}>
          {ride.clientName} · {PAYMENT_METHOD_LABELS[ride.paymentMethod]}
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button style={{ flex: 1 }} title="Refuser" kind="secondary" onPress={onSkip} />
        <Button
          style={{ flex: 1.4 }}
          title="Accepter"
          kind="accent"
          loading={accept.isPending}
          onPress={() => accept.mutate(undefined)}
        />
      </View>
    </Card>
  );
}

export function RideRequests({ partner }: { partner: Partner }) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const query = useData(['ride-requests'], async (s) => {
    const [open, mine] = await Promise.all([s.rides.listRequests(), s.rides.listForDriver()]);
    return {
      open,
      active: mine.find((r) =>
        ['driver_assigned', 'driver_arriving', 'in_progress'].includes(r.status),
      ),
    };
  });
  return (
    <Async query={query}>
      {({ open, active }) => {
        if (active) {
          return (
            <Card style={{ gap: 10 }}>
              <Badge {...RIDE_STATUS[active.status]} />
              <KeyValue label={active.clientName} value={active.fare} strong />
              <T v="small" color="secondary">
                Vers {active.destination.line}
              </T>
              <Button title="Continuer la course" onPress={() => go(`/drive/${active.id}`)} />
            </Card>
          );
        }
        const offer = partner.isAvailable ? open.find((r) => !skipped.includes(r.id)) : undefined;
        return offer ? (
          <RideOffer
            key={offer.id}
            ride={offer}
            onSkip={() => setSkipped((s) => (s.includes(offer.id) ? s : [...s, offer.id]))}
          />
        ) : (
          <Hero
            icon={Car}
            title={partner.isAvailable ? 'En attente de course' : 'Vous êtes indisponible'}
            text={
              partner.isAvailable
                ? 'Une demande simulée arrive dans quelques instants.'
                : 'Passez en Disponible pour recevoir des courses.'
            }
          />
        );
      }}
    </Async>
  );
}
