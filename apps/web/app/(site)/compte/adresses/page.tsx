'use client';

import { Home, MapPin, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PageHeader,
  Select,
} from '@/components/ui';
import { addressSchema, CITIES, getDistrictsOfCity, type SavedAddress } from '@/domain';
import { placeOf } from '@/lib/format';
import { useForm } from '@/lib/form';
import { useAction, useData, useUser } from '@/lib/providers';

const KINDS = [
  { value: 'home' as const, label: 'Maison' },
  { value: 'work' as const, label: 'Travail' },
  { value: 'other' as const, label: 'Autre' },
];

export default function AddressesPage() {
  const user = useUser();
  const query = useData(['addresses'], (s) => s.account.listAddresses());
  const [editing, setEditing] = useState<SavedAddress | 'new' | null>(null);
  const [removing, setRemoving] = useState<SavedAddress>();
  const [kind, setKind] = useState<SavedAddress['kind']>('home');
  const [isDefault, setDefault] = useState(false);
  const form = useForm(addressSchema, {
    label: '',
    line: '',
    details: '',
    cityId: user.cityId ?? 'kinshasa',
    districtId: '',
  });
  const open = (a: SavedAddress | 'new') => {
    setEditing(a);
    const x = a === 'new' ? undefined : a;
    form.setErrors({});
    form.set('label', x?.label ?? '');
    form.set('line', x?.line ?? '');
    form.set('details', x?.details ?? '');
    form.set('cityId', x?.cityId ?? user.cityId ?? 'kinshasa');
    form.set('districtId', x?.districtId ?? '');
    setKind(x?.kind ?? 'home');
    setDefault(x?.isDefault ?? false);
  };
  const save = useAction(
    (s, data: ReturnType<typeof addressSchema.parse>) =>
      s.account.saveAddress({
        ...data,
        districtId: data.districtId || undefined,
        id: editing && editing !== 'new' ? editing.id : undefined,
        kind,
        isDefault,
      }),
    { success: 'Adresse enregistrée', onSuccess: () => setEditing(null) },
  );
  const remove = useAction((s, id: string) => s.account.deleteAddress(id), {
    success: 'Adresse supprimée',
    onSuccess: () => setRemoving(undefined),
  });
  return (
    <>
      <PageHeader
        title="Adresses"
        actions={
          <Button icon={Plus} onClick={() => open('new')}>
            Ajouter
          </Button>
        }
      />
      <Async query={query}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState
                icon={MapPin}
                title="Aucune adresse"
                action={<Button onClick={() => open('new')}>Ajouter une adresse</Button>}
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {list.map((a) => (
                <Card key={a.id}>
                  <div className="flex items-start gap-3">
                    <Home className="mt-0.5 size-5 text-link" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        {a.label ?? KINDS.find((k) => k.value === a.kind)?.label}
                        {a.isDefault ? <Badge tone="brand">Par défaut</Badge> : null}
                      </p>
                      <p className="text-sm text-text-secondary">
                        {a.line}, {placeOf(a)}
                      </p>
                      {a.details ? (
                        <p className="text-sm text-text-secondary">{a.details}</p>
                      ) : null}
                    </div>
                    <IconButton
                      icon={Trash2}
                      label={`Supprimer ${a.label ?? "l'adresse"}`}
                      onClick={() => setRemoving(a)}
                    />
                  </div>
                  <Button size="sm" kind="secondary" className="mt-3" onClick={() => open(a)}>
                    Modifier
                  </Button>
                </Card>
              ))}
            </div>
          )
        }
      </Async>
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Nouvelle adresse' : "Modifier l'adresse"}
        footer={
          <>
            <Button kind="secondary" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button loading={save.isPending} onClick={() => form.submit((d) => save.mutate(d))}>
              Enregistrer
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Type" value={kind} onChange={setKind} options={KINDS} />
          <Field label="Nom" placeholder="Maison, bureau..." {...form.bind('label')} />
          <Field className="sm:col-span-2" label="Adresse ou repère" {...form.bind('line')} />
          <Select
            label="Ville"
            value={form.values.cityId}
            onChange={(v) => {
              form.set('cityId', v);
              form.set('districtId', '');
            }}
            options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Select
            label="Quartier"
            value={form.values.districtId}
            placeholder="Choisir"
            onChange={(v) => form.set('districtId', v)}
            options={getDistrictsOfCity(form.values.cityId).map((d) => ({
              value: d.id,
              label: d.name,
            }))}
          />
          <Field className="sm:col-span-2" label="Précisions" {...form.bind('details')} />
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setDefault(e.target.checked)}
              className="size-4 accent-teal-700"
            />
            Adresse par défaut
          </label>
        </div>
      </Modal>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => removing && remove.mutate(removing.id)}
        loading={remove.isPending}
        danger
        title="Supprimer l'adresse"
        text={removing?.line}
        confirmLabel="Supprimer"
      />
    </>
  );
}
