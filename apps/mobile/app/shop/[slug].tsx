import { useLocalSearchParams } from 'expo-router';
import { Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteButton, ProductRow, Rating } from '@/components/shop';
import {
  Async,
  BackButton,
  Card,
  Chips,
  Hero,
  IconButton,
  List,
  Notice,
  Section,
  styles,
  T,
} from '@/components/ui';
import { formatMoney, SECTOR_LABELS } from '@/domain';
import { go, useData } from '@/lib/app';
import { cartByShop, cartCount, cartTotal, useCart } from '@/lib/cart';
import { placeOf, relativeDay, SECTOR_ICONS } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

export default function ShopScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { slug = '' } = useLocalSearchParams<{ slug: string }>();
  const items = useCart((s) => s.items);
  const [category, setCategory] = useState('all');
  const query = useData(['shop', slug], async (s) => {
    const shop = await s.catalog.getStorefront(slug);
    const [partner, products, reviews] = await Promise.all([
      s.partners.get(shop.partnerId),
      s.catalog.listProducts({ partnerId: shop.partnerId, pageSize: 100 }),
      s.engagement.listReviews(shop.partnerId),
    ]);
    return {
      shop,
      partner,
      reviews,
      products: products.results.filter((p) => p.status !== 'withdrawn'),
    };
  });
  const Icon = SECTOR_ICONS[query.data?.shop.sector ?? 'other'];
  const shops = cartByShop(items).length;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: 215, backgroundColor: theme.accent, overflow: 'hidden' }}>
          <Icon
            size={220}
            color="rgba(255,255,255,0.12)"
            strokeWidth={1.2}
            style={{ position: 'absolute', right: -40, bottom: -40 }}
          />
        </View>
        <View
          style={[
            styles.frame,
            styles.content,
            {
              flex: 0,
              marginTop: -30,
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
              backgroundColor: theme.bg,
              paddingTop: 22,
            },
          ]}
        >
          <Async query={query}>
            {({ shop, partner, products, reviews }) => {
              const soon = shop.sector === 'health';
              const categories = [...new Set(products.map((p) => p.category))];
              const open = partner.isAvailable && !partner.isPaused;
              const delays = products.flatMap((p) => p.leadTimeMinutes ?? []);
              const visible = products.filter((p) => category === 'all' || p.category === category);
              return (
                <>
                  <T v="small" color="link" style={styles.sectionLabel}>
                    {SECTOR_LABELS[shop.sector]} · {placeOf({ districtId: shop.districtId })}
                  </T>
                  <T v="display" accessibilityRole="header">
                    {shop.name}
                  </T>
                  {shop.tagline ? <T color="secondary">{shop.tagline}</T> : null}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Card style={{ flex: 1, padding: 12 }}>
                      <Rating value={partner.ratingAverage ?? 0} />
                      <T v="tiny" color="secondary">
                        {partner.ratingCount} avis
                      </T>
                    </Card>
                    <Card style={{ flex: 1, padding: 12 }}>
                      <T v="medium">
                        {delays.length
                          ? `${Math.min(...delays)} à ${Math.max(...delays) + 10}`
                          : '10 à 20'}
                      </T>
                      <T v="tiny" color="secondary">
                        minutes
                      </T>
                    </Card>
                    <Card style={{ flex: 1, padding: 12 }}>
                      <T v="medium" style={{ color: theme.tones[open ? 'success' : 'warning'].fg }}>
                        {open ? 'Ouvert' : partner.isPaused ? 'En pause' : 'Fermé'}
                      </T>
                      <T v="tiny" color="secondary">
                        {"jusqu'à "}
                        {partner.openingHours[0]?.closesAt ?? ''}
                      </T>
                    </Card>
                  </View>
                  {soon ? (
                    <Notice tone="warning">
                      La commande en pharmacie sera bientôt disponible.
                    </Notice>
                  ) : null}
                  {categories.length > 1 ? (
                    <Chips
                      scroll
                      value={category}
                      onChange={setCategory}
                      options={[
                        { value: 'all', label: 'Tout' },
                        ...categories.map((c) => ({ value: c, label: c })),
                      ]}
                    />
                  ) : null}
                  {visible.length === 0 ? (
                    <Hero
                      icon={Icon}
                      title="Catalogue vide"
                      text="Ce commerce n'a rien publié pour le moment."
                    />
                  ) : null}
                  {visible.map((p) => (
                    <ProductRow
                      key={p.id}
                      product={p}
                      shopName={shop.name}
                      cityId={shop.cityId}
                      disabled={soon || !open}
                    />
                  ))}
                  {reviews.length > 0 ? (
                    <Section title="Avis certifiés">
                      <List>
                        {reviews.slice(0, 5).map((r) => (
                          <View key={r.id} style={{ paddingVertical: 12, gap: 3 }}>
                            <View style={[styles.row, { justifyContent: 'space-between' }]}>
                              <T v="medium">{r.authorName}</T>
                              <Rating value={r.rating} />
                            </View>
                            {r.comment ? <T v="small">{r.comment}</T> : null}
                            <T v="tiny" color="secondary">
                              {relativeDay(r.createdAt)}
                            </T>
                            {r.reply ? (
                              <T v="small" color="link">
                                Réponse : {r.reply}
                              </T>
                            ) : null}
                          </View>
                        ))}
                      </List>
                    </Section>
                  ) : null}
                </>
              );
            }}
          </Async>
        </View>
      </ScrollView>
      <View
        pointerEvents="box-none"
        style={[
          styles.row,
          { position: 'absolute', top: insets.top + 10, left: 20, right: 20, gap: 8 },
        ]}
      >
        <BackButton />
        <View style={{ flex: 1 }} pointerEvents="none" />
        {query.data ? (
          <>
            <IconButton
              icon={Share2}
              label="Partager ce commerce"
              onPress={() =>
                void Share.share({
                  message: `${query.data?.shop.name} est sur Kabi Delivery.`,
                }).catch(() => {})
              }
            />
            <FavoriteButton partnerId={query.data.shop.partnerId} />
          </>
        ) : null}
      </View>
      {items.length > 0 ? (
        <View
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: Math.max(insets.bottom, 12) + 10,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voir mon panier"
            onPress={() => go('/cart')}
            style={[
              styles.row,
              styles.frame,
              {
                flex: 0,
                borderRadius: 32,
                backgroundColor: theme.primary,
                padding: 9,
                paddingLeft: 22,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <T v="medium" color="white">
                {cartCount(items)} article{cartCount(items) > 1 ? 's' : ''} · {shops} commerce
                {shops > 1 ? 's' : ''}
              </T>
              <T v="tiny" color="white">
                Un seul coursier pour tout
              </T>
            </View>
            <View
              style={[
                styles.center,
                { backgroundColor: '#FFFFFF', height: 46, borderRadius: 23, paddingHorizontal: 18 },
              ]}
            >
              <T v="medium" style={{ color: '#00247F' }}>
                {formatMoney(cartTotal(items))}
              </T>
            </View>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
