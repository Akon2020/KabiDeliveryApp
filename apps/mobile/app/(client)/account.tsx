import {
  Bell,
  CircleHelp,
  Clock,
  Fingerprint,
  Heart,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  Pencil,
  RotateCcw,
  Store,
  Wallet,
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
import { formatRdcPhone, getCity, PAYMENT_METHOD_LABELS } from '@/domain';
import { confirm, go, openSpace, useAction, useApp, useData, useUser } from '@/lib/app';
import { useCart } from '@/lib/cart';
import { useTheme } from '@/lib/theme';

export default function AccountScreen() {
  const theme = useTheme();
  const user = useUser();
  const { layer, preferences, refreshSession } = useApp();
  const clearCart = useCart((s) => s.clear);
  const addresses = useData(['addresses'], (s) => s.account.listAddresses(), !!user.id);
  const wallets = useData(['wallets'], (s) => s.account.listWallets(), !!user.id);
  const main = wallets.data?.find((w) => w.isDefault);
  const logout = useAction((s) => s.auth.logout(), {
    onSuccess: async () => {
      clearCart();
      await refreshSession();
      openSpace('/login');
    },
  });
  const theme_ = { system: 'Thème du système', light: 'Thème clair', dark: 'Thème sombre' }[
    preferences.themeMode
  ];
  return (
    <Screen
      tab
      title="Mon compte"
      right={<IconButton icon={Bell} label="Notifications" onPress={() => go('/notifications')} />}
    >
      <Card style={[styles.row, { gap: 14, backgroundColor: theme.primary }]}>
        <Avatar name={`${user.firstName} ${user.lastName}`} size={60} tone="solid" />
        <View style={{ flex: 1 }}>
          <T v="heading" color="white">
            {user.firstName} {user.lastName}
          </T>
          <T v="small" color="white">
            {user.phone ? formatRdcPhone(user.phone) : ''}
            {user.cityId ? ` · ${getCity(user.cityId)?.name}` : ''}
          </T>
        </View>
        <IconButton
          icon={Pencil}
          kind="glass"
          label="Modifier mon profil"
          onPress={() => go('/profile')}
        />
      </Card>
      <Section title="Compte">
        <List>
          <Row
            icon={MapPin}
            tone="navy"
            title="Adresses de livraison"
            subtitle={`${addresses.data?.length ?? 0} adresse(s) enregistrée(s)`}
            onPress={() => go('/addresses')}
          />
          <Row
            icon={Wallet}
            tone="navy"
            title="Moyens de paiement"
            subtitle={
              main ? `${PAYMENT_METHOD_LABELS[main.method]} par défaut` : 'Espèces à la livraison'
            }
            onPress={() => go('/wallets')}
          />
          <Row
            icon={Heart}
            tone="navy"
            title="Favoris"
            subtitle="Vos commerces préférés"
            onPress={() => go('/favorites')}
          />
          <Row
            icon={MessageSquare}
            tone="navy"
            title="Messages"
            subtitle="Commerces, coursiers et support"
            onPress={() => go('/messages')}
          />
          <Row
            icon={Clock}
            tone="navy"
            title="Mon activité et exports"
            subtitle="Tout votre historique daté, en PDF"
            onPress={() => go('/activity')}
          />
        </List>
      </Section>
      <Section title="Préférences">
        <List>
          <Row icon={Bell} title="Notifications" onPress={() => go('/notification-settings')} />
          <Row
            icon={Fingerprint}
            title="Sécurité et biométrie"
            subtitle={preferences.biometricUnlock ? 'Empreinte activée' : 'Empreinte désactivée'}
            onPress={() => go('/security')}
          />
          <Row
            icon={Moon}
            title="Apparence et langue"
            subtitle={`${theme_} · Français`}
            onPress={() => go('/appearance')}
          />
          <Row icon={CircleHelp} title="Aide et support" onPress={() => go('/help')} />
        </List>
      </Section>
      <Card
        style={[styles.row, { gap: 12, backgroundColor: theme.accent }]}
        onPress={() => go(user.partnerId ? '/requests' : '/partner-onboarding')}
        label="Espace partenaire"
      >
        <Store size={24} color="#FFFFFF" />
        <View style={{ flex: 1 }}>
          <T v="strong" color="white">
            {user.partnerId ? 'Ouvrir mon espace partenaire' : 'Devenir partenaire'}
          </T>
          <T v="small" color="white">
            Commerce, transport, livraison ou services
          </T>
        </View>
      </Card>
      {layer.mock ? (
        <Button
          title="Réinitialiser la démo"
          kind="secondary"
          icon={RotateCcw}
          onPress={() =>
            confirm(
              'Réinitialiser la démo',
              'Les données fictives reviennent à leur état de départ et vous êtes déconnecté.',
              'Réinitialiser',
              () => {
                clearCart();
                void layer.mock?.reset().then(() => openSpace('/login'));
              },
            )
          }
        />
      ) : null}
      <Button
        title="Se déconnecter"
        kind="danger"
        icon={LogOut}
        loading={logout.isPending}
        onPress={() => logout.mutate(undefined)}
      />
    </Screen>
  );
}
