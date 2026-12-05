'use client';

import { Package } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PaymentChoice } from '@/components/PaymentChoice';
import {
  Button,
  Card,
  Chips,
  EmptyState,
  Field,
  KeyValue,
  PageHeader,
  Select,
  SimulationNote,
  TextArea,
} from '@/components/ui';
import { DEMO_PRICING } from '@/data';
import {
  CITIES,
  formatMoney,
  getDistrictsOfCity,
  parcelSchema,
  type PaymentMethod,
} from '@/domain';
import { useCity } from '@/lib/city';
import { useForm } from '@/lib/form';
import { useAction, useApp } from '@/lib/providers';

const SIZES = [
  { value: '1', label: 'Petit, 1 kg' },
  { value: '5', label: 'Moyen, 5 kg' },
  { value: '15', label: 'Grand, 15 kg' },
];

export default function ParcelPage() {
  const router = useRouter();
  const { user } = useApp();
  const [cityId, setCity] = useCity();
  const [size, setSize] = useState('1');
  const [method, setMethod] = useState<PaymentMethod>('mpesa');
  const [pickup, setPickup] = useState({ line: '', districtId: '' });
  const [dropoff, setDropoff] = useState({ line: '', districtId: '' });
  const form = useForm(parcelSchema, {
    description: '',
    receiverName: '',
    receiverPhone: '',
    notes: '',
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
        notes: data.notes || undefined,
        channel: 'web',
      }),
    {
      onSuccess: (o) =>
        router.push(
          o.status === 'payment_pending'
            ? `/paiement/${o.id}`
            : `/compte/commandes/${o.id}?confirmee=1`,
        ),
    },
  );
  const send = () =>
    form.submit((data) => create.mutate(data), {
      weightKg: Number(size),
      notes: form.values.notes || undefined,
      pickup: { line: pickup.line, cityId, districtId: pickup.districtId || undefined },
      dropoff: { line: dropoff.line, cityId, districtId: dropoff.districtId || undefined },
    });
  const districts = getDistrictsOfCity(cityId).map((d) => ({ value: d.id, label: d.name }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <PageHeader
        title="Envoyer un colis"
        subtitle="Un coursier récupère votre colis et le remet au destinataire contre le code de remise."
      />
      {user?.role !== 'client' ? (
        <Card>
          <EmptyState
            icon={Package}
            title="Connectez-vous pour envoyer un colis"
            text="L'envoi est réservé aux comptes clients. La création d'un compte prend une minute."
            action={
              <div className="flex gap-2">
                <Button href="/connexion?suite=/colis">Se connecter</Button>
                <Button href="/inscription" kind="secondary">
                  Créer un compte
                </Button>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-6">
            <Card title="Trajet du colis">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Ville"
                  value={cityId}
                  onChange={setCity}
                  options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
                />
                <span className="hidden sm:block" />
                <Field
                  label="Adresse d'enlèvement"
                  value={pickup.line}
                  onChange={(e) => setPickup((p) => ({ ...p, line: e.target.value }))}
                  error={form.errors['pickup.line']}
                />
                <Select
                  label="Quartier d'enlèvement"
                  value={pickup.districtId}
                  placeholder="Choisir"
                  onChange={(v) => setPickup((p) => ({ ...p, districtId: v }))}
                  options={districts}
                />
                <Field
                  label="Adresse de livraison"
                  value={dropoff.line}
                  onChange={(e) => setDropoff((p) => ({ ...p, line: e.target.value }))}
                  error={form.errors['dropoff.line']}
                />
                <Select
                  label="Quartier de livraison"
                  value={dropoff.districtId}
                  placeholder="Choisir"
                  onChange={(v) => setDropoff((p) => ({ ...p, districtId: v }))}
                  options={districts}
                />
              </div>
            </Card>
            <Card title="Colis et destinataire">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  className="sm:col-span-2"
                  label="Contenu du colis"
                  {...form.bind('description')}
                />
                <div className="sm:col-span-2">
                  <p className="mb-2 text-sm font-medium">Taille</p>
                  <Chips label="Taille du colis" value={size} onChange={setSize} options={SIZES} />
                </div>
                <Field label="Nom du destinataire" {...form.bind('receiverName')} />
                <Field
                  label="Téléphone du destinataire"
                  type="tel"
                  {...form.bind('receiverPhone')}
                />
                <TextArea
                  className="sm:col-span-2"
                  label="Instructions (facultatif)"
                  rows={2}
                  {...form.bind('notes')}
                />
              </div>
            </Card>
            <Card title="Paiement">
              <PaymentChoice value={method} onChange={setMethod} />
            </Card>
          </div>
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card title="Tarif">
              <KeyValue strong label="Envoi de colis" value={DEMO_PRICING.parcelFee} />
              <Button block size="lg" className="mt-4" loading={create.isPending} onClick={send}>
                Envoyer, {formatMoney(DEMO_PRICING.parcelFee)}
              </Button>
              <div className="mt-3">
                <SimulationNote>Tarif de démonstration.</SimulationNote>
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
