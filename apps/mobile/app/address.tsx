import { LocateFixed, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { MapArt } from '@/components/MapArt';
import { Button, Chips, Field, List, Row, Screen, T, Toggle } from '@/components/ui';
import {
  addressSchema,
  CITIES,
  getDistrictsOfCity,
  type Coordinates,
  type SavedAddress,
} from '@/domain';
import { back, useAction, useApp, useUser } from '@/lib/app';
import { requestLocation } from '@/lib/device';
import { useForm } from '@/lib/helpers';

const KINDS: { value: SavedAddress['kind']; label: string }[] = [
  { value: 'home', label: 'Maison' },
  { value: 'work', label: 'Travail' },
  { value: 'other', label: 'Autre' },
];

export default function AddressScreen() {
  const user = useUser();
  const { showToast } = useApp();
  const [kind, setKind] = useState<SavedAddress['kind']>('home');
  const [isDefault, setDefault] = useState(true);
  const [coordinates, setCoordinates] = useState<Coordinates>();
  const form = useForm(addressSchema, {
    line: '',
    details: '',
    cityId: user.cityId ?? 'kinshasa',
    districtId: '',
  });
  const save = useAction(
    (s) =>
      s.account.saveAddress({
        kind,
        isDefault,
        coordinates,
        label: KINDS.find((k) => k.value === kind)?.label,
        line: form.values.line.trim(),
        details: form.values.details.trim() || undefined,
        cityId: form.values.cityId,
        districtId: form.values.districtId || undefined,
      }),
    { success: 'Adresse enregistrée', onSuccess: () => back('/addresses') },
  );
  const locate = async () => {
    const position = await requestLocation();
    setCoordinates(position ?? undefined);
    showToast(position ? 'Position ajoutée à cette adresse' : 'Position indisponible');
  };
  return (
    <Screen
      title="Nouvelle adresse"
      footer={
        <Button
          title="Enregistrer l'adresse"
          loading={save.isPending}
          onPress={() => form.submit(() => save.mutate(undefined))}
        />
      }
    >
      <MapArt height={150} />
      <Button
        small
        kind="secondary"
        icon={LocateFixed}
        title={coordinates ? 'Position enregistrée' : 'Utiliser ma position'}
        onPress={() => void locate()}
      />
      <Chips value={kind} onChange={setKind} options={KINDS} />
      <Field label="Adresse" icon={MapPin} placeholder="Numéro, avenue" {...form.bind('line')} />
      <Field
        label="Repère"
        placeholder="Par exemple : portail bleu, face à l'école"
        {...form.bind('details')}
      />
      <T v="small">Ville</T>
      <Chips
        scroll
        value={form.values.cityId}
        onChange={(id) => {
          form.set('cityId', id);
          form.set('districtId', '');
        }}
        options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
      />
      <T v="small">Quartier</T>
      <Chips
        outline
        value={form.values.districtId}
        onChange={(id) => form.set('districtId', id)}
        options={getDistrictsOfCity(form.values.cityId).map((d) => ({
          value: d.id,
          label: d.name,
        }))}
      />
      <List>
        <Row
          title="Adresse par défaut"
          right={<Toggle label="Adresse par défaut" value={isDefault} onChange={setDefault} />}
        />
      </List>
    </Screen>
  );
}
