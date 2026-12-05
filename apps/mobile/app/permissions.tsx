import { Bell, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, IconTile, Screen, styles, T, Toggle } from '@/components/ui';
import { openSpace, useApp } from '@/lib/app';
import { requestLocation, requestNotifications } from '@/lib/device';
import { useTheme } from '@/lib/theme';

export default function PermissionsScreen() {
  const theme = useTheme();
  const { preferences, setPreferences } = useApp();
  const [location, setLocation] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [busy, setBusy] = useState(false);
  const next = async () => {
    setBusy(true);
    if (location) await requestLocation();
    const push = notifications && (await requestNotifications());
    setPreferences({ notifications: { ...preferences.notifications, push } });
    openSpace('/home');
  };
  const items = [
    {
      icon: MapPin,
      title: 'Localisation',
      text: 'Proposer les commerces et les conducteurs proches de vous.',
      value: location,
      set: setLocation,
    },
    {
      icon: Bell,
      title: 'Notifications',
      text: 'Être prévenu quand le commerce accepte et quand le coursier arrive.',
      value: notifications,
      set: setNotifications,
    },
  ];
  return (
    <Screen
      noBack
      footer={
        <>
          <Button title="Continuer" loading={busy} onPress={() => void next()} />
          <Button title="Plus tard" kind="ghost" onPress={() => openSpace('/home')} />
        </>
      }
    >
      <View
        style={[
          styles.center,
          { height: 220, borderRadius: 30, backgroundColor: theme.tones.brand.bg },
        ]}
      >
        <View
          style={[
            styles.center,
            { width: 104, height: 104, borderRadius: 52, backgroundColor: theme.accent },
          ]}
        >
          <MapPin size={42} color="#FFFFFF" />
        </View>
      </View>
      <T v="display">Deux autorisations utiles</T>
      <T color="secondary">
        Kabi fonctionne sans elles, mais vous perdriez le suivi en direct et les alertes de
        livraison.
      </T>
      {items.map((item) => (
        <Card key={item.title} style={[styles.row, { gap: 14 }]}>
          <IconTile icon={item.icon} size={50} round={false} />
          <View style={{ flex: 1 }}>
            <T v="strong">{item.title}</T>
            <T v="small" color="secondary">
              {item.text}
            </T>
          </View>
          <Toggle label={item.title} value={item.value} onChange={item.set} />
        </Card>
      ))}
    </Screen>
  );
}
