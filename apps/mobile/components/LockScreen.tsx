import { Fingerprint } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Button, Keypad, T } from '@/components/ui';
import { openSpace, useAction, useApp, useUser } from '@/lib/app';
import { authenticate, readPin } from '@/lib/device';
import { useTheme } from '@/lib/theme';

/** Déverrouillage par empreinte, visage ou code à 4 chiffres de l'application. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useUser();
  const { refreshSession } = useApp();
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const biometric = useCallback(async () => {
    if (await authenticate('Déverrouiller Kabi Delivery')) onUnlock();
  }, [onUnlock]);

  useEffect(() => {
    void biometric();
  }, [biometric]);

  const onDigit = async (digit: string) => {
    const next = (code + digit).slice(0, 4);
    setCode(next);
    setError(false);
    if (next.length < 4) return;
    if (next === (await readPin())) onUnlock();
    else {
      setError(true);
      setCode('');
    }
  };

  const logout = useAction((s) => s.auth.logout(), {
    onSuccess: async () => {
      await refreshSession();
      onUnlock();
      openSpace('/login');
    },
  });

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: theme.bg,
          paddingTop: insets.top + 60,
          paddingHorizontal: 24,
          zIndex: 50,
        },
      ]}
    >
      <View
        style={{ alignItems: 'center', gap: 16, width: '100%', maxWidth: 420, alignSelf: 'center' }}
      >
        <Avatar name={`${user.firstName} ${user.lastName}`} size={72} />
        <T v="title">Bon retour, {user.firstName}</T>
        <T color={error ? 'danger' : 'secondary'} center>
          {error
            ? 'Code incorrect. Réessayez.'
            : 'Saisissez votre code ou utilisez votre empreinte'}
        </T>
        <View style={{ flexDirection: 'row', gap: 14, marginVertical: 8 }}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                borderWidth: 2,
                borderColor: i < code.length ? theme.primary : theme.placeholder,
                backgroundColor: i < code.length ? theme.primary : 'transparent',
              }}
            />
          ))}
        </View>
        <Keypad onDigit={(d) => void onDigit(d)} onDelete={() => setCode((c) => c.slice(0, -1))} />
        <Button
          title="Utiliser l'empreinte"
          kind="secondary"
          icon={Fingerprint}
          onPress={() => void biometric()}
        />
        <Button
          title="Code oublié ? Se reconnecter par SMS"
          kind="ghost"
          onPress={() => logout.mutate(undefined)}
        />
      </View>
    </View>
  );
}
