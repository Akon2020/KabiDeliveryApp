import { Camera, Mail, User } from 'lucide-react-native';
import { Image } from 'expo-image';
import React from 'react';
import { View } from 'react-native';
import { Avatar, Button, Chips, Field, Notice, Screen, T } from '@/components/ui';
import { CITIES, emailSchema, formatRdcPhone, requiredText, z } from '@/domain';
import { back, confirm, useAction, useUser } from '@/lib/app';
import { takePhoto } from '@/lib/device';
import { useForm } from '@/lib/helpers';

const schema = z.object({
  firstName: requiredText(60),
  lastName: requiredText(60),
  email: z.union([z.literal(''), emailSchema]),
  cityId: requiredText(40),
});

export default function ProfileScreen() {
  const user = useUser();
  const form = useForm(schema, {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email ?? '',
    cityId: user.cityId ?? 'kinshasa',
  });
  const save = useAction(
    (s, data: z.output<typeof schema>) =>
      s.account.updateProfile({ ...data, email: data.email || undefined }),
    { success: 'Profil enregistré', onSuccess: () => back('/account') },
  );
  const photo = useAction(async (s) => {
    const picked = await takePhoto();
    if (picked) await s.account.updateProfile({ avatarUrl: picked.uri });
  });
  const remove = useAction(
    (s) =>
      s.engagement.createComplaint({
        subject: 'Suppression de compte',
        description: 'Je demande la suppression de mon compte et de mes données.',
      }),
    { success: 'Demande de suppression envoyée au support' },
  );
  return (
    <Screen
      title="Mon profil"
      footer={
        <Button
          title="Enregistrer"
          loading={save.isPending}
          onPress={() => form.submit((data) => save.mutate(data))}
        />
      }
    >
      <View style={{ alignItems: 'center', gap: 12 }}>
        {user.avatarUrl ? (
          <Image
            source={{ uri: user.avatarUrl }}
            style={{ width: 96, height: 96, borderRadius: 48 }}
            accessibilityLabel="Photo de profil"
          />
        ) : (
          <Avatar name={`${user.firstName} ${user.lastName}`} size={96} />
        )}
        <Button
          small
          kind="secondary"
          icon={Camera}
          title="Changer la photo"
          loading={photo.isPending}
          onPress={() => photo.mutate(undefined)}
        />
      </View>
      <Field label="Prénom" icon={User} {...form.bind('firstName')} />
      <Field label="Nom" icon={User} {...form.bind('lastName')} />
      <Field
        label="E-mail (facultatif)"
        icon={Mail}
        keyboardType="email-address"
        autoCapitalize="none"
        {...form.bind('email')}
      />
      <T v="small">Ville</T>
      <Chips
        value={form.values.cityId}
        onChange={(v) => form.set('cityId', v)}
        options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
      />
      <Notice>
        Numéro de connexion : {user.phone ? formatRdcPhone(user.phone) : ''}. Contactez le support
        pour le changer.
      </Notice>
      <Button
        title="Demander la suppression du compte"
        kind="danger"
        loading={remove.isPending}
        onPress={() =>
          confirm(
            'Supprimer mon compte',
            'Une demande est envoyée au support. Les opérations en cours restent à régler.',
            'Envoyer la demande',
            () => remove.mutate(undefined),
          )
        }
      />
    </Screen>
  );
}
