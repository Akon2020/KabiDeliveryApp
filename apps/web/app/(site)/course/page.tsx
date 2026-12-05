'use client';

import { Car } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useState } from 'react';
import {
  Button,
  Card,
  Chips,
  cx,
  EmptyState,
  Field,
  PageHeader,
  Select,
  SimulationNote,
  Skeleton,
} from '@/components/ui';
import {
  CITIES,
  formatMoney,
  PAYMENT_METHOD_LABELS,
  VEHICLE_KIND_LABELS,
  type AddressSnapshot,
  type PaymentMethod,
  type RideVehicleKind,
} from '@/domain';
import { useCity } from '@/lib/city';
import { VEHICLE_ICONS } from '@/lib/icons';
import { useAction, useApp, useData } from '@/lib/providers';

const METHODS: PaymentMethod[] = ['cash', 'mpesa', 'airtel', 'orange'];

/** Illustration du trajet. Aucune carte réelle n'est raccordée en démonstration. */
function RouteArt({ ready }: { ready: boolean }) {
  return (
    <div className="relative h-64 overflow-hidden rounded-2xl bg-surface-muted lg:h-full lg:min-h-[480px]">
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" aria-hidden>
        <g className="stroke-white dark:stroke-white/10" strokeWidth="18" fill="none">
          <path d="M40 0v400M190 0v400M330 0v400M0 120h400M0 260h400M0 350h400" />
        </g>
        {ready ? (
          <path
            d="M40 260h150V160h140V60"
            fill="none"
            className="stroke-navy dark:stroke-teal-300"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        ) : null}
        <circle cx="40" cy="260" r="12" className="fill-navy dark:fill-white" />
        {ready ? <circle cx="330" cy="60" r="12" className="fill-teal-700" /> : null}
      </svg>
      <p className="absolute bottom-3 left-3 rounded-lg bg-surface px-2 py-1 text-xs text-text-secondary">
        Carte indicative
      </p>
    </div>
  );
}

export default function RidePage() {
  const router = useRouter();
  const { user } = useApp();
  const [cityId, setCity] = useCity();
  const isClient = user?.role === 'client';
  const addresses = useData(['addresses'], (s) => s.account.listAddresses(), isClient);
  const [from, setFrom] = useState<string>();
  const [to, setTo] = useState('');
  const [kind, setKind] = useState<RideVehicleKind>('moto');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const start = from ?? addresses.data?.find((a) => a.isDefault)?.line ?? '';
  const deferredStart = useDeferredValue(start.trim());
  const deferredTo = useDeferredValue(to.trim());
  const ready = deferredStart.length > 2 && deferredTo.length > 2;
  const snapshot = (line: string): AddressSnapshot => ({ line: line.trim(), cityId });
  const fares = useData(
    ['fares', cityId, deferredStart, deferredTo],
    (s) => s.rides.estimate(snapshot(deferredStart), snapshot(deferredTo)),
    isClient && ready,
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
    { onSuccess: (ride) => router.push(`/compte/trajets/${ride.id}`) },
  );

  if (!isClient) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        <PageHeader
          title="Trajets"
          subtitle="Moto, taxi, tricycle ou minibus, avec un tarif annoncé avant le départ."
        />
        <Card>
          <EmptyState
            icon={Car}
            title="Connectez-vous pour demander une course"
            text="La demande de course est réservée aux comptes clients."
            action={
              <div className="flex gap-2">
                <Button href="/connexion?suite=/course">Se connecter</Button>
                <Button href="/inscription" kind="secondary">
                  Créer un compte
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
        <Card>
          <h1 className="text-2xl font-semibold">Où allez-vous ?</h1>
          <title>Demander une course - Kabi Delivery</title>
          <div className="mt-5 flex flex-col gap-4">
            <Select
              label="Ville"
              value={cityId}
              onChange={setCity}
              options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Field
              label="Départ"
              value={start}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="Adresse ou lieu de prise en charge"
            />
            {addresses.data?.length ? (
              <Chips
                label="Adresses enregistrées"
                value={addresses.data.find((a) => a.line === start)?.id ?? ''}
                onChange={(id) => setFrom(addresses.data?.find((a) => a.id === id)?.line ?? '')}
                options={addresses.data.map((a) => ({ value: a.id, label: a.label ?? a.line }))}
              />
            ) : null}
            <Field
              label="Arrivée"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Adresse ou lieu de destination"
            />
          </div>

          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-medium">Véhicule</legend>
            {!ready ? (
              <p className="text-sm text-text-secondary">
                Indiquez le départ et l&apos;arrivée pour voir les tarifs.
              </p>
            ) : fares.isLoading || !fares.data ? (
              <div className="flex flex-col gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Véhicule">
                {fares.data.map((f) => {
                  const Icon = VEHICLE_ICONS[f.vehicleKind];
                  const selected = f.vehicleKind === kind;
                  return (
                    <button
                      key={f.vehicleKind}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setKind(f.vehicleKind)}
                      className={cx(
                        'flex items-center gap-3 rounded-2xl border p-3 text-left',
                        selected
                          ? 'border-navy ring-1 ring-navy dark:border-teal-300 dark:ring-teal-300'
                          : 'border-border hover:bg-surface-muted',
                      )}
                    >
                      <span className="flex size-10 items-center justify-center rounded-xl bg-secondary-soft text-navy dark:bg-white/10 dark:text-white">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {VEHICLE_KIND_LABELS[f.vehicleKind].label}
                        </span>
                        <span className="block text-sm text-text-secondary">
                          {VEHICLE_KIND_LABELS[f.vehicleKind].capacity}, {f.durationMinutes} min
                        </span>
                      </span>
                      <span className="font-semibold">{formatMoney(f.price)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="mt-6">
            <Chips
              label="Paiement"
              value={method}
              onChange={setMethod}
              options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
            />
            <p className="mt-2 text-xs text-text-secondary">
              {method === 'cash'
                ? "Espèces remises au conducteur à l'arrivée."
                : 'Paiement mobile money à la fin du trajet.'}
            </p>
          </div>

          <Button
            block
            size="lg"
            className="mt-6"
            disabled={!ready || !fare}
            loading={create.isPending}
            onClick={() => create.mutate(undefined)}
          >
            {fare ? `Commander la course, ${formatMoney(fare.price)}` : 'Commander la course'}
          </Button>
          <p className="mt-3 text-xs text-text-secondary">
            Tarif annoncé avant le départ. Aucun supplément ne peut vous être demandé.
          </p>
          <div className="mt-3">
            <SimulationNote>
              Tarifs et attribution du conducteur simulés pour la démonstration.
            </SimulationNote>
          </div>
        </Card>
        <RouteArt ready={ready && !!fare} />
      </div>
    </div>
  );
}
