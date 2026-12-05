import { useLocalSearchParams } from 'expo-router';
import { Mail, Phone } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Checkbox, Chips, Field, Screen, T } from '@/components/ui';
import { CITIES, clientRegistrationSchema } from '@/domain';
import { go, useAction } from '@/lib/app';
import { useForm } from '@/lib/helpers';

export default function RegisterScreen() {
  const { role } = useLocalSearchParams<{ role?: string }>();
  const [accepted, setAccepted] = useState(false);
  const form = useForm(clientRegistrationSchema, {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    cityId: 'kinshasa',
  });
  const register = useAction(
    async (s, input: { firstName: string; lastName: string; phone: string; cityId: string }) => {
      const user = await s.account.register({ ...input, email: form.values.email });
      await s.auth.requestOtp(user.phone ?? input.phone);
      return user;
    },
    {
      silent: true,
      onSuccess: (user) => {
        const next = role === 'partner' ? '/partner-onboarding' : '/permissions';
        go(`/otp?phone=${encodeURIComponent(user.phone ?? '')}&next=${encodeURIComponent(next)}`);
      },
    },
  );
  return (
    <Screen
      title="Créer un compte"
      footer={
        <Button
          title="Créer mon compte"
          disabled={!accepted}
          loading={register.isPending}
          onPress={() => form.submit((data) => register.mutate(data))}
        />
      }
    >
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field
          label="Prénom"
          autoComplete="given-name"
          style={{ flex: 1 }}
          {...form.bind('firstName')}
        />
        <Field
          label="Nom"
          autoComplete="family-name"
          style={{ flex: 1 }}
          {...form.bind('lastName')}
        />
      </View>
      <Field
        label="Numéro de téléphone"
        icon={Phone}
        keyboardType="phone-pad"
        placeholder="81 234 5678"
        hint="Un code de vérification vous sera envoyé."
        {...form.bind('phone')}
        error={form.errors.phone || register.error?.message}
      />
      <Field
        label="E-mail (facultatif)"
        icon={Mail}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="vous@exemple.com"
        {...form.bind('email')}
      />
      <T v="small">Votre ville</T>
      <Chips
        options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
        value={form.values.cityId}
        onChange={(cityId) => form.set('cityId', cityId)}
      />
      <Checkbox checked={accepted} onChange={setAccepted}>
        {
          "J'accepte les conditions d'utilisation et la politique de confidentialité de Kabi Delivery."
        }
      </Checkbox>
      <Button
        title="Lire les conditions"
        kind="ghost"
        small
        onPress={() => go('/terms')}
        style={{ alignSelf: 'flex-start' }}
      />
    </Screen>
  );
}
