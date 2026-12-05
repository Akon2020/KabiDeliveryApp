import { Flag, MapPin, Package, Phone, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { Button, Chips, Field, Notice, Screen, T } from '@/components/ui';
import { DEMO_PRICING } from '@/data';
import { parcelSchema, PAYMENT_METHOD_LABELS, formatMoney, type PaymentMethod } from '@/domain';
import { replace, useAction, useData, useUser } from '@/lib/app';
import { useForm } from '@/lib/helpers';

const SIZES = [
  { value: 1, label: 'Petit, 1 kg' },
  { value: 5, label: 'Moyen, 5 kg' },
  { value: 15, label: 'Grand, 15 kg' },
];
const METHODS: PaymentMethod[] = ['mpesa', 'airtel', 'orange', 'cash'];

export default function ParcelScreen() {
  const user = useUser();
  const cityId = user.cityId ?? 'kinshasa';
  const addresses = useData(['addresses'], (s) => s.account.listAddresses());
  const home = addresses.data?.find((a) => a.isDefault)?.line ?? '';
  const [pickup, setPickup] = useState<string>();
  const [dropoff, setDropoff] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('mpesa');
  const form = useForm(parcelSchema, {
    description: '',
    receiverName: '',
    receiverPhone: '',
    weightKg: 1,
  });
  const create = useAction(
    (s, data: ReturnType<typeof parcelSchema.parse>) =>
      s.orders.createParcel({
        parcel: {
          description: data.description,
          weightKg: data.weightKg,
          receiverName: data.receiverName,
          receiverPhone: data.receiverPhone,
          pickup: data.pickup,
        },
        dropoff: data.dropoff,
        paymentMethod: method,
        channel: 'mobile',
      }),
    {
      onSuccess: (o) =>
        replace(o.status === 'payment_pending' ? `/payment/${o.id}` : `/confirmed/${o.id}`),
    },
  );
  const send = () =>
    form.submit((data) => create.mutate(data), {
      pickup: { line: pickup ?? home, cityId },
      dropoff: { line: dropoff, cityId },
    });
  return (
    <Screen
      title="Envoyer un colis"
      footer={
        <Button
          title={`Envoyer · ${formatMoney(DEMO_PRICING.parcelFee)}`}
          loading={create.isPending}
          onPress={send}
        />
      }
    >
      <Field
        label="Enlèvement"
        icon={MapPin}
        placeholder="Adresse ou repère"
        value={pickup ?? home}
        onChangeText={setPickup}
        error={form.errors['pickup.line']}
      />
      <Field
        label="Livraison"
        icon={Flag}
        placeholder="Adresse ou repère"
        value={dropoff}
        onChangeText={setDropoff}
        error={form.errors['dropoff.line']}
      />
      <Field label="Destinataire" icon={User} {...form.bind('receiverName')} />
      <Field
        label="Téléphone du destinataire"
        icon={Phone}
        keyboardType="phone-pad"
        {...form.bind('receiverPhone')}
      />
      <Field
        label="Contenu"
        icon={Package}
        placeholder="Par exemple : documents, vêtements"
        {...form.bind('description')}
      />
      <T v="small">Taille</T>
      <Chips
        value={form.values.weightKg}
        onChange={(v) => form.set('weightKg', v)}
        options={SIZES}
      />
      <T v="small">Paiement</T>
      <Chips
        scroll
        outline
        value={method}
        onChange={setMethod}
        options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
      />
      <Notice>
        Frais de démonstration. Le destinataire donne le code de remise au coursier pour recevoir le
        colis.
      </Notice>
    </Screen>
  );
}
