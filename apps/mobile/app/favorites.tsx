import { Heart } from 'lucide-react-native';
import React from 'react';
import { ShopCard } from '@/components/shop';
import { Async, Hero, Screen } from '@/components/ui';
import { go, useData } from '@/lib/app';

export default function FavoritesScreen() {
  const query = useData(['favorites'], (s) => s.account.listFavorites());
  return (
    <Screen title="Favoris">
      <Async query={query}>
        {(shops) =>
          shops.length === 0 ? (
            <Hero
              icon={Heart}
              title="Aucun favori"
              text="Touchez le coeur d'un commerce pour le retrouver ici."
              action="Explorer les commerces"
              onAction={() => go('/shops')}
            />
          ) : (
            shops.map((shop) => <ShopCard key={shop.partnerId} shop={shop} />)
          )
        }
      </Async>
    </Screen>
  );
}
