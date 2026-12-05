import { Fingerprint, KeyRound, LogOut, Smartphone } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CodeInput,
  List,
  Notice,
  Row,
  Screen,
  Section,
  Segmented,
  T,
  Toggle,
} from '@/components/ui';
import { openSpace, useAction, useApp } from '@/lib/app';
import { authenticate, biometricsAvailable, readPin, savePin } from '@/lib/device';

export default function SecurityScreen() {
  const { preferences, setPreferences, refreshSession, showToast } = useApp();
  const [available, setAvailable] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    void biometricsAvailable().then(setAvailable);
    void readPin().then((pin) => setHasPin(!!pin));
  }, []);
  const toggle = async (key: 'biometricUnlock' | 'biometricPayments', value: boolean) => {
    if (value && !(await authenticate('Confirmer avec votre empreinte'))) return;
    if (value && key === 'biometricUnlock' && !hasPin) {
      // Le code reste le seul recours si l'empreinte ne fonctionne plus.
      setCode('');
      showToast("Choisissez d'abord un code de secours");
      return;
    }
    setPreferences({ [key]: value });
  };
  const save = async () => {
    if (!code) return;
    await savePin(code);
    setHasPin(true);
    setCode(null);
    showToast("Code de l'application enregistré");
  };
  const logout = useAction((s) => s.auth.logout(), {
    onSuccess: async () => {
      await refreshSession();
      openSpace('/login');
    },
  });
  return (
    <Screen title="Sécurité et biométrie">
      {available ? null : (
        <Notice tone="warning">
          {"Aucune empreinte ou reconnaissance faciale n'est configurée sur cet appareil."}
        </Notice>
      )}
      <List>
        <Row
          icon={Fingerprint}
          title="Déverrouiller avec l'empreinte"
          subtitle="Empreinte ou visage, selon le téléphone"
          right={
            <Toggle
              label="Déverrouiller avec l'empreinte"
              disabled={!available}
              value={preferences.biometricUnlock}
              onChange={(v) => void toggle('biometricUnlock', v)}
            />
          }
        />
        <Row
          icon={Fingerprint}
          title="Confirmer les paiements"
          subtitle="Avant chaque paiement mobile money"
          right={
            <Toggle
              label="Confirmer les paiements avec l'empreinte"
              disabled={!available}
              value={preferences.biometricPayments}
              onChange={(v) => void toggle('biometricPayments', v)}
            />
          }
        />
      </List>
      <Section title="Verrouiller après">
        <Segmented
          value={preferences.lockAfterMinutes}
          onChange={(lockAfterMinutes) => setPreferences({ lockAfterMinutes })}
          options={[
            { value: 0, label: 'Tout de suite' },
            { value: 5, label: '5 min' },
            { value: 60, label: '1 heure' },
          ]}
        />
      </Section>
      {available ? (
        <List>
          <Row
            icon={KeyRound}
            title="Code de l'application"
            subtitle={hasPin ? 'Modifier le code à 4 chiffres' : 'Créer un code à 4 chiffres'}
            onPress={() => setCode(code === null ? '' : null)}
          />
        </List>
      ) : null}
      {code !== null ? (
        <Card style={{ gap: 14 }}>
          <T v="medium">Nouveau code</T>
          <CodeInput value={code} onChange={setCode} label="Nouveau code" />
          <Button
            title="Enregistrer le code"
            disabled={code.length < 4}
            onPress={() => void save()}
          />
        </Card>
      ) : null}
      <Section title="Appareils connectés">
        <List>
          <Row
            icon={Smartphone}
            title="Cet appareil"
            subtitle="La gestion des autres appareils arrive avec le serveur"
            right={<Badge label="Actif" tone="success" />}
          />
          <Row
            icon={LogOut}
            danger
            title="Se déconnecter de cet appareil"
            onPress={() => logout.mutate(undefined)}
          />
        </List>
      </Section>
    </Screen>
  );
}
