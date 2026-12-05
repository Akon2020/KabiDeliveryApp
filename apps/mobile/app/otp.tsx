import { useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, CodeInput, IconTile, Screen, T } from '@/components/ui';
import { formatRdcPhone } from '@/domain';
import { back, openSpace, useAction, useApp } from '@/lib/app';

export default function OtpScreen() {
  const { phone = '', next } = useLocalSearchParams<{ phone: string; next?: string }>();
  const { refreshSession } = useApp();
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(30);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = useAction((s, value: string) => s.auth.verifyOtp(phone, value), {
    silent: true,
    onSuccess: async (session) => {
      await refreshSession();
      if (next) openSpace(next);
      else openSpace(session.user.role === 'partner' ? '/requests' : '/home');
    },
  });
  const resend = useAction((s) => s.auth.requestOtp(phone), {
    success: 'Un nouveau code a été envoyé.',
    onSuccess: () => setWait(30),
  });

  return (
    <Screen
      title=""
      footer={
        <Button
          title="Vérifier"
          disabled={code.length < 4}
          loading={verify.isPending}
          onPress={() => verify.mutate(code)}
        />
      }
    >
      <View style={{ alignItems: 'center' }}>
        <IconTile icon={Lock} tone="navy" size={88} />
      </View>
      <T v="display">Code de vérification</T>
      <T color="secondary">
        Saisissez le code à 4 chiffres envoyé au <T v="strong">{formatRdcPhone(phone)}</T>.
      </T>
      <CodeInput
        label="Code de vérification"
        value={code}
        onChange={(value) => {
          setCode(value);
          if (value.length === 4) verify.mutate(value);
        }}
      />
      {verify.error ? <T color="danger">{verify.error.message}</T> : null}
      {wait > 0 ? (
        <T v="small" color="secondary">
          {"Vous n'avez rien reçu ? Renvoyer dans 0:"}
          {String(wait).padStart(2, '0')}
        </T>
      ) : (
        <Button
          title="Renvoyer le code"
          kind="secondary"
          small
          loading={resend.isPending}
          onPress={() => resend.mutate(undefined)}
        />
      )}
      <Button
        title="Modifier le numéro"
        kind="ghost"
        small
        onPress={() => back('/login')}
        style={{ alignSelf: 'flex-start' }}
      />
    </Screen>
  );
}
