import {
  Bell,
  CircleHelp,
  FileText,
  Fingerprint,
  LogOut,
  Moon,
  Pencil,
  ShoppingBag,
  Star,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  IconButton,
  List,
  Row,
  Screen,
  Section,
  styles,
  T,
} from '@/components/ui';
import { ACTIVITIES } from '@/domain';
import { go, openSpace, useAction, useApp } from '@/lib/app';
import { placeOf } from '@/lib/helpers';
import { usePartner } from '@/lib/partner';
import { useTheme } from '@/lib/theme';

export default function BusinessScreen() {
  const theme = useTheme();
  const { refreshSession } = useApp();
  const { partner, activity } = usePartner();
  const logout = useAction((s) => s.auth.logout(), {
    onSuccess: async () => {
      await refreshSession();
      openSpace('/login');
    },
  });
  return (
    <Screen tab title="Mon activité">
      <Card style={[styles.row, { gap: 14, backgroundColor: theme.primary }]}>
        <Avatar name={partner?.displayName ?? 'Kabi'} size={60} tone="solid" />
        <View style={{ flex: 1 }}>
          <T v="heading" style={{ color: theme.onPrimary }}>
            {partner?.displayName}
          </T>
          <T v="small" style={{ color: theme.onPrimary }}>
            {activity ? ACTIVITIES[activity].label : ''}
            {partner ? ` · ${placeOf({ cityId: partner.cityId })}` : ''}
          </T>
        </View>
        <IconButton
          icon={Pencil}
          kind="glass"
          label="Modifier mon activité"
          onPress={() => go('/business-info')}
        />
      </Card>
      <Section title="Activité">
        <List>
          <Row
            icon={FileText}
            tone="navy"
            title="Documents et conditions"
            subtitle="Dossier, justificatifs, version acceptée"
            onPress={() => go('/partner-file')}
          />
          <Row icon={Star} tone="navy" title="Avis des clients" onPress={() => go('/reviews')} />
        </List>
      </Section>
      <Section title="Préférences">
        <List>
          <Row icon={Bell} title="Notifications" onPress={() => go('/notification-settings')} />
          <Row icon={Fingerprint} title="Sécurité et biométrie" onPress={() => go('/security')} />
          <Row icon={Moon} title="Apparence et langue" onPress={() => go('/appearance')} />
          <Row icon={CircleHelp} title="Aide et support" onPress={() => go('/help')} />
        </List>
      </Section>
      <Button
        title="Passer en mode client"
        icon={ShoppingBag}
        kind="secondary"
        onPress={() => openSpace('/home')}
      />
      <Button
        title="Se déconnecter"
        icon={LogOut}
        kind="danger"
        loading={logout.isPending}
        onPress={() => logout.mutate(undefined)}
      />
    </Screen>
  );
}
