import { Clock, Search, X } from 'lucide-react-native';
import React, { useDeferredValue, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ProductRow, shopPath } from '@/components/shop';
import {
  Async,
  BackButton,
  Chips,
  Field,
  Hero,
  List,
  Row,
  Screen,
  Section,
  styles,
} from '@/components/ui';
import { SECTOR_LABELS } from '@/domain';
import { go, useApp, useData, useUser } from '@/lib/app';
import { placeOf, SECTOR_ICONS } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

export default function SearchScreen() {
  const theme = useTheme();
  const user = useUser();
  const { preferences, setPreferences } = useApp();
  const [text, setText] = useState('');
  const [scope, setScope] = useState<'all' | 'products' | 'shops'>('all');
  const search = useDeferredValue(text.trim());
  const cityId = user.cityId ?? 'kinshasa';
  const results = useData(
    ['search', cityId, search],
    async (s) => {
      const [products, shops, all] = await Promise.all([
        s.catalog.listProducts({ cityId, search, status: 'available', pageSize: 30 }),
        s.catalog.listStorefronts({ cityId, search, pageSize: 20 }),
        s.catalog.listStorefronts({ cityId, pageSize: 100 }),
      ]);
      return { products: products.results, shops: shops.results, all: all.results };
    },
    search.length > 1,
  );
  const remember = () => {
    if (search.length < 2) return;
    const recentSearches = [
      search,
      ...preferences.recentSearches.filter((r) => r !== search),
    ].slice(0, 5);
    setPreferences({ recentSearches });
  };
  return (
    <Screen
      header={
        <View style={styles.header}>
          <BackButton />
          <Field
            autoFocus
            icon={Search}
            placeholder="Un plat, un commerce, un produit"
            value={text}
            onChangeText={setText}
            onSubmitEditing={remember}
            onBlur={remember}
            returnKeyType="search"
            style={{ flex: 1 }}
            right={
              text ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Effacer la recherche"
                  hitSlop={12}
                  onPress={() => setText('')}
                >
                  <X size={17} color={theme.text} />
                </Pressable>
              ) : undefined
            }
          />
        </View>
      }
    >
      <Chips
        value={scope}
        onChange={setScope}
        options={[
          { value: 'all', label: 'Tout' },
          { value: 'products', label: 'Produits' },
          { value: 'shops', label: 'Commerces' },
        ]}
      />
      {search.length > 1 ? (
        <Async query={results}>
          {({ products, shops, all }) => (
            <>
              {products.length + shops.length === 0 ? (
                <Hero
                  icon={Search}
                  title="Aucun résultat"
                  text={`Rien ne correspond à « ${search} » dans votre ville.`}
                />
              ) : null}
              {scope !== 'shops' && products.length > 0 ? (
                <Section title="Produits">
                  {products.map((p) => {
                    const shop = all.find((x) => x.partnerId === p.partnerId);
                    return (
                      <ProductRow
                        key={p.id}
                        product={p}
                        showShop
                        shopName={shop?.name ?? ''}
                        cityId={cityId}
                        disabled={shop?.sector === 'health'}
                      />
                    );
                  })}
                </Section>
              ) : null}
              {scope !== 'products' && shops.length > 0 ? (
                <Section title="Commerces">
                  <List>
                    {shops.map((shop) => (
                      <Row
                        key={shop.partnerId}
                        icon={SECTOR_ICONS[shop.sector]}
                        title={shop.name}
                        subtitle={`${SECTOR_LABELS[shop.sector]} · ${placeOf({ districtId: shop.districtId })}`}
                        onPress={() => go(shopPath(shop))}
                      />
                    ))}
                  </List>
                </Section>
              ) : null}
            </>
          )}
        </Async>
      ) : preferences.recentSearches.length > 0 ? (
        <Section
          title="Recherches récentes"
          action="Effacer"
          onAction={() => setPreferences({ recentSearches: [] })}
        >
          <List>
            {preferences.recentSearches.map((r) => (
              <Row key={r} icon={Clock} tone="neutral" title={r} onPress={() => setText(r)} />
            ))}
          </List>
        </Section>
      ) : null}
    </Screen>
  );
}
