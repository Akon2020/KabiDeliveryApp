import React from 'react';
import { List, Notice, Row, Screen, Section, Toggle } from '@/components/ui';
import { useApp } from '@/lib/app';
import { requestNotifications } from '@/lib/device';

const WHAT = [
  { key: 'orders', title: 'Commandes et trajets', subtitle: 'Chaque étape importante' },
  { key: 'messages', title: 'Messages', subtitle: 'Commerces, coursiers, support' },
  { key: 'payments', title: 'Paiements', subtitle: 'Confirmations et remboursements' },
];
const HOW = [
  { key: 'push', title: 'Sur le téléphone', subtitle: "Notifications à l'écran" },
  { key: 'sms', title: 'Par SMS', subtitle: 'Actif quand le serveur sera connecté' },
  { key: 'quiet', title: 'Ne pas déranger la nuit', subtitle: 'De 22:00 à 07:00' },
];

export default function NotificationSettingsScreen() {
  const { preferences, setPreferences, showToast } = useApp();
  const values = preferences.notifications;
  const set = async (key: string, value: boolean) => {
    if (key === 'push' && value && !(await requestNotifications())) {
      showToast('Autorisez les notifications dans les réglages du téléphone');
      return;
    }
    setPreferences({ notifications: { ...values, [key]: value } });
  };
  const rows = (items: typeof WHAT) => (
    <List>
      {items.map((i) => (
        <Row
          key={i.key}
          title={i.title}
          subtitle={i.subtitle}
          right={
            <Toggle
              label={i.title}
              value={values[i.key] ?? false}
              onChange={(v) => void set(i.key, v)}
            />
          }
        />
      ))}
    </List>
  );
  return (
    <Screen title="Notifications">
      <Section title="Me prévenir pour">{rows(WHAT)}</Section>
      <Section title="Comment">{rows(HOW)}</Section>
      <Notice>Le code de connexion est toujours envoyé, même si tout est désactivé.</Notice>
    </Screen>
  );
}
