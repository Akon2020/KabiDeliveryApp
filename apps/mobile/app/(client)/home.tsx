import { Image } from 'expo-image';
import {
  Bell,
  Car,
  ChevronDown,
  Clock,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  Store,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { ShopCard } from '@/components/shop';
import { Async, Card, Chips, IconButton, IconTile, Screen, styles, T } from '@/components/ui';
import { SECTOR_LABELS, type Sector } from '@/domain';
import { go, useApp, useData, useUser } from '@/lib/app';
import { placeOf } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

const SECTORS: Sector[] = [
  'food',
  'groceries',
  'electronics',
  'fashion',
  'spare_parts',
  'services',
  'health',
];

export default function HomeScreen() {
  const theme = useTheme();
  const user = useUser();
  const { user: session } = useApp();
  const [sector, setSector] = useState<Sector | 'all'>('all');
  const addresses = useData(['addresses'], (s) => s.account.listAddresses(), !!session);
  const notifications = useData(['notifications'], (s) => s.notifications.listMine(), !!session);
  const address = addresses.data?.find((a) => a.isDefault);
  const cityId = user.cityId ?? 'kinshasa';
  const shops = useData(['shops', cityId, sector], (s) =>
    s.catalog.listStorefronts({
      cityId,
      sector: sector === 'all' ? undefined : sector,
      pageSize: 50,
    }),
  );
  const unread = notifications.data?.results.some((n) => !n.readAt);

  return (
    <Screen
      tab
      refreshing={shops.isRefetching}
      onRefresh={() => void shops.refetch()}
      header={
        <View style={[styles.header, { justifyContent: 'space-between' }]}>
          <Image
            source={require('@/assets/images/logo.png')}
            tintColor={theme.dark ? '#FFFFFF' : undefined}
            style={{ width: 70, height: 40 }}
            contentFit="contain"
            accessibilityLabel="Kabi Delivery"
          />
          <View style={[styles.row, { gap: 8, flexShrink: 1 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Changer d'adresse"
              onPress={() => go('/addresses')}
              style={[
                styles.row,
                {
                  gap: 7,
                  height: 44,
                  borderRadius: 22,
                  paddingHorizontal: 14,
                  backgroundColor: theme.surface,
                  flexShrink: 1,
                },
              ]}
            >
              <MapPin size={15} color={theme.link} />
              <T v="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                {placeOf(address ?? { cityId })}
              </T>
              <ChevronDown size={14} color={theme.placeholder} />
            </Pressable>
            <IconButton
              icon={Bell}
              label="Notifications"
              badge={unread}
              onPress={() => go('/notifications')}
            />
          </View>
        </View>
      }
    >
      <View>
        <T v="display" accessibilityRole="header">
          Bonjour {user.firstName}
        </T>
        <T color="secondary">{"Que souhaitez-vous faire aujourd'hui ?"}</T>
      </View>
      <View style={[styles.row, { gap: 10 }]}>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Rechercher un plat, un commerce, un produit"
          onPress={() => go('/search')}
          style={[
            styles.row,
            {
              flex: 1,
              gap: 12,
              height: 52,
              borderRadius: 26,
              paddingHorizontal: 18,
              backgroundColor: theme.surface,
            },
          ]}
        >
          <Search size={17} color={theme.placeholder} />
          <T color="secondary" numberOfLines={1} style={{ flex: 1 }}>
            Un plat, un commerce, un produit
          </T>
        </Pressable>
        <IconButton
          icon={SlidersHorizontal}
          kind="primary"
          size={52}
          label="Filtrer les commerces"
          onPress={() => go('/shops')}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Trajet : taxi, moto ou tricycle"
          onPress={() => go('/ride')}
          style={{
            flex: 1,
            minHeight: 188,
            borderRadius: 24,
            padding: 18,
            justifyContent: 'space-between',
            backgroundColor: theme.primary,
            overflow: 'hidden',
          }}
        >
          <View
            style={[
              styles.center,
              { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)' },
            ]}
          >
            <Car size={20} color="#FFFFFF" />
          </View>
          <Car
            size={110}
            color="rgba(255,255,255,0.1)"
            style={{ position: 'absolute', right: -24, bottom: 4 }}
          />
          <View>
            <T v="heading" color="white">
              Trajet
            </T>
            <T v="tiny" color="white">
              Taxi, moto ou tricycle
            </T>
          </View>
        </Pressable>
        <View style={{ flex: 1, gap: 12 }}>
          <Shortcut
            title="Colis"
            text="Envoyer en ville"
            icon={Package}
            filled
            onPress={() => go('/parcel')}
          />
          <Shortcut
            title="Commerces"
            text="Restos, boutiques"
            icon={Store}
            onPress={() => go('/shops')}
          />
        </View>
      </View>
      <Chips
        scroll
        value={sector}
        onChange={setSector}
        options={[
          { value: 'all' as const, label: 'Tout' },
          ...SECTORS.map((s) => ({ value: s, label: SECTOR_LABELS[s] })),
        ]}
      />
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T v="heading">Près de vous</T>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={() => go('/shops')}>
          <T v="small" color="link">
            Tout voir
          </T>
        </Pressable>
      </View>
      <Async query={shops} rows={1}>
        {(page) =>
          page.results.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 8 }}>
              <IconTile icon={Store} />
              <T v="small" color="secondary" center>
                Aucun commerce dans cette catégorie pour le moment.
              </T>
            </Card>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}
            >
              {page.results.map((shop) => (
                <ShopCard key={shop.partnerId} shop={shop} wide />
              ))}
            </ScrollView>
          )
        }
      </Async>
      <OngoingOrder />
    </Screen>
  );
}

function Shortcut({
  title,
  text,
  icon: Icon,
  filled,
  onPress,
}: {
  title: string;
  text: string;
  icon: typeof Store;
  filled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.row,
        { flex: 1, gap: 4, borderRadius: 24, paddingHorizontal: 12, paddingVertical: 14 },
        { backgroundColor: filled ? theme.accent : theme.surface },
      ]}
    >
      <View style={{ flex: 1 }}>
        <T v="strong" color={filled ? 'white' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </T>
        <T v="tiny" color={filled ? 'white' : 'text'}>
          {text}
        </T>
      </View>
      <Icon size={20} color={filled ? '#FFFFFF' : theme.link} />
    </Pressable>
  );
}

/** Rappel de la commande en cours, pour y revenir en un geste. */
function OngoingOrder() {
  const { user } = useApp();
  const orders = useData(
    ['orders', 'active'],
    (s) => s.orders.listMine({ status: 'active' }),
    !!user,
  );
  const order = orders.data?.results[0];
  if (!order) return null;
  return (
    <Card
      onPress={() => go(`/order/${order.id}`)}
      style={[styles.row, { gap: 12 }]}
      label={`Commande ${order.reference} en cours`}
    >
      <IconTile icon={Clock} />
      <View style={{ flex: 1 }}>
        <T v="strong">Commande en cours</T>
        <T v="small" color="secondary">
          {order.reference}
        </T>
      </View>
      <T v="small" color="link">
        Suivre
      </T>
    </Card>
  );
}
