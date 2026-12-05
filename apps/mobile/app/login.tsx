import { Image } from 'expo-image';
import { CircleHelp } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Button, Field, Notice, Screen, styles, T } from '@/components/ui';
import { loginSchema } from '@/domain';
import { go, useAction, useApp } from '@/lib/app';
import { useForm } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

export default function LoginScreen() {
  const theme = useTheme();
  const { layer } = useApp();
  const form = useForm(loginSchema, { phone: '' });
  const request = useAction((s, phone: string) => s.auth.requestOtp(phone), {
    silent: true,
    onSuccess: (result) => go(`/otp?phone=${encodeURIComponent(result.phone)}`),
  });
  const submit = () => form.submit(({ phone }) => request.mutate(phone));
  return (
    <Screen
      title=""
      footer={
        <>
          <Button title="Recevoir le code" onPress={submit} loading={request.isPending} />
          <View style={[styles.row, { justifyContent: 'center', gap: 4, flexWrap: 'wrap' }]}>
            <T v="small">Pas encore de compte ?</T>
            <Pressable accessibilityRole="link" hitSlop={10} onPress={() => go('/role-select')}>
              <T v="small" color="link" style={{ textDecorationLine: 'underline' }}>
                {"S'inscrire"}
              </T>
            </Pressable>
          </View>
          <Pressable accessibilityRole="link" onPress={() => go('/terms')}>
            <T v="tiny" color="secondary" center>
              {
                "En continuant, vous acceptez les conditions d'utilisation et la politique de confidentialité."
              }
            </T>
          </Pressable>
        </>
      }
    >
      <Image
        source={require('@/assets/images/logo.png')}
        tintColor={theme.dark ? '#FFFFFF' : undefined}
        style={{ width: 120, height: 64 }}
        contentFit="contain"
        accessibilityLabel="Kabi Delivery"
      />
      <T v="display">Connexion</T>
      <T color="secondary">Entrez votre numéro de téléphone. Nous vous envoyons un code par SMS.</T>
      <Field
        label="Numéro de téléphone"
        placeholder="81 000 0001"
        keyboardType="phone-pad"
        autoComplete="tel"
        returnKeyType="done"
        onSubmitEditing={submit}
        {...form.bind('phone')}
        error={form.errors.phone || request.error?.message}
      />
      {layer.config.source === 'mock' ? (
        <Notice icon={CircleHelp} tone="navy">
          Démonstration : client 81 000 0001, restaurant 81 000 0101, coursier 81 000 0002,
          conducteur 81 000 0110. Code 1234.
        </Notice>
      ) : null}
    </Screen>
  );
}
