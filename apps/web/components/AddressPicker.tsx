'use client';

import { MapPin, Plus } from 'lucide-react';
import { useState } from 'react';
import { Async, Button, cx, Field, Select } from '@/components/ui';
import { addressSchema, CITIES, getDistrictsOfCity, type SavedAddress } from '@/domain';
import { placeOf } from '@/lib/format';
import { useForm } from '@/lib/form';
import { useAction, useData } from '@/lib/providers';

/** Choix d'une adresse enregistrée, ou ajout d'une nouvelle adresse sur place. */
export function AddressPicker({
  value,
  onChange,
  cityId,
}: {
  value?: string;
  onChange: (address: SavedAddress) => void;
  cityId?: string;
}) {
  const addresses = useData(['addresses'], (s) => s.account.listAddresses());
  const [adding, setAdding] = useState(false);
  const form = useForm(addressSchema, {
    label: '',
    line: '',
    details: '',
    cityId: cityId ?? 'kinshasa',
    districtId: '',
  });
  const save = useAction(
    (s, data: ReturnType<typeof addressSchema.parse>) =>
      s.account.saveAddress({
        ...data,
        districtId: data.districtId || undefined,
        kind: 'other',
        isDefault: false,
      }),
    {
      success: 'Adresse enregistrée',
      onSuccess: (created) => {
        setAdding(false);
        onChange(created);
        void addresses.refetch();
      },
    },
  );
  return (
    <Async query={addresses} rows={2}>
      {(list) => {
        const usable = list.filter((a) => !cityId || a.cityId === cityId);
        return (
          <div className="flex flex-col gap-2">
            {usable.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={value === a.id}
                onClick={() => onChange(a)}
                className={cx(
                  'flex items-start gap-3 rounded-xl border p-3 text-left',
                  value === a.id
                    ? 'border-teal bg-teal-50 dark:bg-teal-900'
                    : 'border-border hover:bg-surface-muted',
                )}
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-link" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-medium">{a.label ?? 'Adresse'}</span>
                  <span className="block text-sm text-text-secondary">
                    {a.line}, {placeOf(a)}
                  </span>
                </span>
              </button>
            ))}
            {cityId && list.length > usable.length ? (
              <p className="text-xs text-text-secondary">
                Seules les adresses de la ville de la commande sont proposées.
              </p>
            ) : null}
            {adding ? (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
                <Field
                  label="Nom de l'adresse"
                  placeholder="Maison, bureau..."
                  {...form.bind('label')}
                />
                <Field label="Adresse ou repère" {...form.bind('line')} />
                <Select
                  label="Ville"
                  value={form.values.cityId}
                  onChange={(v) => {
                    form.set('cityId', v);
                    form.set('districtId', '');
                  }}
                  options={CITIES.filter((c) => !cityId || c.id === cityId).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  error={form.errors.cityId}
                />
                <Select
                  label="Quartier"
                  value={form.values.districtId}
                  onChange={(v) => form.set('districtId', v)}
                  placeholder="Choisir"
                  options={getDistrictsOfCity(form.values.cityId).map((d) => ({
                    value: d.id,
                    label: d.name,
                  }))}
                />
                <Field
                  className="sm:col-span-2"
                  label="Précisions (facultatif)"
                  {...form.bind('details')}
                />
                <div className="flex gap-2 sm:col-span-2">
                  <Button
                    loading={save.isPending}
                    onClick={() => form.submit((data) => save.mutate(data))}
                  >
                    Enregistrer
                  </Button>
                  <Button kind="ghost" onClick={() => setAdding(false)}>
                    Annuler
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                kind="ghost"
                icon={Plus}
                className="self-start"
                onClick={() => setAdding(true)}
              >
                Ajouter une adresse
              </Button>
            )}
          </div>
        );
      }}
    </Async>
  );
}

export function toSnapshot(address: SavedAddress) {
  const { label, line, details, cityId, districtId, coordinates } = address;
  return { label, line, details, cityId, districtId, coordinates };
}
