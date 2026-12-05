import { Flag, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { MapScreen } from '@/components/MapArt';
import { Async, Button, Card, Chips, Field, IconTile, Notice, styles, T } from '@/components/ui';
import {
  formatMoney,
  PAYMENT_METHOD_LABELS,
  VEHICLE_KIND_LABELS,
  type AddressSnapshot,
  type PaymentMethod,
  type RideVehicleKind,
} from '@/domain';
import { replace, useAction, useData, useUser } from '@/lib/app';
import { VEHICLE_ICONS } from '@/lib/helpers';

const METHODS: PaymentMethod[] = ['cash', 'mpesa', 'airtel', 'orange'];

export default function RideRequestScreen() {
  const user = useUser();
  const cityId = user.cityId ?? 'kinshasa';
  const addresses = useData(['addresses'], (s) => s.account.listAddresses());
  const [from, setFrom] = useState<string>();
  const [to, setTo] = useState('');
  const [kind, setKind] = useState<RideVehicleKind>('moto');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const start = from ?? addresses.data?.find((a) => a.isDefault)?.line ?? '';
  const snapshot = (line: string): AddressSnapshot => ({ line: line.trim(), cityId });
  const ready = start.trim().length > 2 && to.trim().length > 2;
  const fares = useData(
    ['fares', start, to],
    (s) => s.rides.estimate(snapshot(start), snapshot(to)),
    ready,
  );
  const fare = fares.data?.find((f) => f.vehicleKind === kind);
  const create = useAction(
    (s) =>
      s.rides.create({
        vehicleKind: kind,
        pickup: snapshot(start),
        destination: snapshot(to),
        paymentMethod: method,
      }),
    { onSuccess: (ride) => replace(`/ride/${ride.id}`) },
  );
  return (
    <MapScreen
      height={250}
      route={ready}
      pill={ready && fare ? `${fare.distanceKm} km · ${fare.durationMinutes} min` : undefined}
      footer={
        <Button
          title={`Commander${ready && fare ? ` · ${formatMoney(fare.price)}` : ''}`}
          disabled={!ready || !fare}
          loading={create.isPending}
          onPress={() => create.mutate(undefined)}
        />
      }
    >
      <T v="title" accessibilityRole="header">
        Où allez-vous ?
      </T>
      <Field
        label="Départ"
        icon={MapPin}
        placeholder="Adresse ou repère"
        value={start}
        onChangeText={setFrom}
      />
      <Field
        label="Arrivée"
        icon={Flag}
        placeholder="Adresse ou repère"
        value={to}
        onChangeText={setTo}
      />
      {addresses.data?.length && !to ? (
        <Chips
          scroll
          outline
          value={undefined}
          onChange={(line: string) => setTo(line)}
          options={addresses.data
            .filter((a) => a.line !== start)
            .map((a) => ({ value: a.line, label: a.label ?? a.line }))}
        />
      ) : null}
      {ready ? (
        <>
          <Async query={fares}>
            {(list) =>
              list.map((f) => (
                <Card
                  key={f.vehicleKind}
                  selected={f.vehicleKind === kind}
                  onPress={() => setKind(f.vehicleKind)}
                  label={`${VEHICLE_KIND_LABELS[f.vehicleKind].label}, ${formatMoney(f.price)}`}
                  style={[styles.row, { gap: 12, padding: 12 }]}
                >
                  <IconTile
                    icon={VEHICLE_ICONS[f.vehicleKind]}
                    tone={f.vehicleKind === kind ? 'navy' : 'brand'}
                    round={false}
                  />
                  <View style={{ flex: 1 }}>
                    <T v="strong">{VEHICLE_KIND_LABELS[f.vehicleKind].label}</T>
                    <T v="small" color="secondary">
                      {VEHICLE_KIND_LABELS[f.vehicleKind].capacity}
                    </T>
                  </View>
                  <T v="strong">{formatMoney(f.price)}</T>
                </Card>
              ))
            }
          </Async>
          <Chips
            scroll
            outline
            value={method}
            onChange={setMethod}
            options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
          />
          <Notice>Tarif annoncé avant le départ. Aucun supplément ne peut être ajouté.</Notice>
        </>
      ) : null}
    </MapScreen>
  );
}
