import { useLocalSearchParams } from 'expo-router';
import { Camera, Check } from 'lucide-react-native';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import { MapScreen } from '@/components/MapArt';
import { ContactCard } from '@/components/order';
import { DeliveryCard } from '@/components/partner/DeliveryRequests';
import {
  Async,
  Button,
  Card,
  Checkbox,
  CodeInput,
  Hero,
  Notice,
  Screen,
  Section,
  T,
} from '@/components/ui';
import { DEMO_OTP } from '@/data';
import { formatMoney } from '@/domain';
import { openSpace, useAction, useApp, useData } from '@/lib/app';
import { takePhoto } from '@/lib/device';

export default function MissionScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { layer } = useApp();
  const query = useData(['order', id], (s) => s.orders.get(id));
  const [pin, setPin] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [cash, setCash] = useState(false);
  const deliveryId = query.data?.delivery?.id ?? '';
  const pickup = useAction((s) => s.orders.confirmPickup(deliveryId), {
    success: 'Enlèvement confirmé',
  });
  const complete = useAction((s) =>
    s.orders.completeDelivery(deliveryId, { pin, proofPhotoUrl: photo }),
  );
  const order = query.data;
  const delivery = order?.delivery;
  if (!order || !delivery) {
    return (
      <Screen title="Mission">
        <Async query={query}>{() => null}</Async>
      </Screen>
    );
  }
  if (delivery.status === 'delivered') {
    return (
      <Screen
        title={order.reference}
        footer={<Button title="Nouvelles missions" onPress={() => openSpace('/requests')} />}
      >
        <Hero
          icon={Check}
          title="Livraison terminée"
          text={`${formatMoney(delivery.fee)} de frais de livraison.`}
        />
      </Screen>
    );
  }
  const collect = delivery.status === 'accepted';
  const onCash = order.paymentMethod === 'cash';
  return (
    <MapScreen
      route
      height={260}
      pill={order.reference}
      footer={
        collect ? (
          <Button
            title="Tout est récupéré"
            loading={pickup.isPending}
            onPress={() => pickup.mutate(undefined)}
          />
        ) : (
          <Button
            title="Confirmer la remise"
            disabled={pin.length < 4 || !photo || (onCash && !cash)}
            loading={complete.isPending}
            onPress={() => complete.mutate(undefined)}
          />
        )
      }
    >
      <T v="title">{collect ? 'Récupérez les articles' : 'Remettez la commande'}</T>
      <ContactCard
        name={order.parcel?.receiverName ?? order.clientName}
        subtitle={order.parcel ? 'Destinataire' : 'Client'}
        phone={order.parcel?.receiverPhone ?? order.clientPhone}
        chat={{ kind: 'client_courier', context: { kind: 'order', id } }}
      />
      <DeliveryCard delivery={delivery} />
      {collect ? null : (
        <>
          <Section title="Code de remise">
            <CodeInput value={pin} onChange={setPin} label="Code de remise du client" />
            {layer.mock ? (
              <Notice>Démonstration : les clients simulés donnent le code {DEMO_OTP}.</Notice>
            ) : null}
          </Section>
          <Section title="Preuve de remise">
            <Card style={{ gap: 12 }}>
              {photo ? (
                <Image
                  source={{ uri: photo }}
                  style={{ height: 160, borderRadius: 14 }}
                  accessibilityLabel="Photo de la remise"
                />
              ) : null}
              <Button
                title={photo ? 'Reprendre la photo' : 'Prendre une photo'}
                icon={Camera}
                kind="secondary"
                onPress={() => void takePhoto().then((p) => p && setPhoto(p.uri))}
              />
            </Card>
          </Section>
          {onCash ? (
            <Card>
              <Checkbox checked={cash} onChange={setCash}>
                {`J'ai encaissé ${formatMoney(order.total)} en espèces`}
              </Checkbox>
            </Card>
          ) : null}
        </>
      )}
    </MapScreen>
  );
}
