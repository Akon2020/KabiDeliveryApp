import React from 'react';
import { View } from 'react-native';
import { Async, Button, Field, Screen, Section } from '@/components/ui';
import { requiredText, z, type Partner } from '@/domain';
import { back, useAction } from '@/lib/app';
import { useForm } from '@/lib/helpers';
import { usePartner } from '@/lib/partner';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Heure au format 08:00.');
const schema = z.object({
  displayName: requiredText(120),
  contactName: requiredText(120),
  address: requiredText(200),
  opensAt: time,
  closesAt: time,
});

function Form({ partner }: { partner: Partner }) {
  const form = useForm(schema, {
    displayName: partner.displayName,
    contactName: partner.contactName,
    address: partner.address ?? '',
    opensAt: partner.openingHours[0]?.opensAt ?? '08:00',
    closesAt: partner.openingHours[0]?.closesAt ?? '21:00',
  });
  const save = useAction(
    (s, { opensAt, closesAt, ...info }: z.output<typeof schema>) =>
      s.partnerSpace.updateInfo({
        ...info,
        openingHours: partner.openingHours.map((h) => ({ ...h, opensAt, closesAt })),
      }),
    { success: 'Informations enregistrées', onSuccess: () => back('/business') },
  );
  return (
    <>
      <Field label="Nom affiché" {...form.bind('displayName')} />
      <Field label="Personne joignable" {...form.bind('contactName')} />
      <Field label="Adresse ou point de collecte" {...form.bind('address')} />
      <Section title="Horaires">
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label="Ouverture" style={{ flex: 1 }} {...form.bind('opensAt')} />
          <Field label="Fermeture" style={{ flex: 1 }} {...form.bind('closesAt')} />
        </View>
      </Section>
      <Button
        title="Enregistrer"
        loading={save.isPending}
        onPress={() => form.submit((data) => save.mutate(data))}
      />
    </>
  );
}

export default function BusinessInfoScreen() {
  const { query } = usePartner();
  return (
    <Screen title="Mon activité">
      <Async query={query}>{({ partner }) => <Form key={partner.id} partner={partner} />}</Async>
    </Screen>
  );
}
