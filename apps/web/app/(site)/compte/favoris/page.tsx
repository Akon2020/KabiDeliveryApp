'use client';

import { Heart } from 'lucide-react';
import { StorefrontCard } from '@/components/shop';
import { Async, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { useData } from '@/lib/providers';

export default function FavoritesPage() {
  const query = useData(['favorites'], (s) => s.account.listFavorites());
  return (
    <>
      <PageHeader title="Favoris" />
      <Async query={query}>
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState
                icon={Heart}
                title="Aucun favori"
                text="Ajoutez un commerce à vos favoris depuis sa vitrine."
                action={<Button href="/commerces">Explorer</Button>}
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((s, i) => (
                <StorefrontCard key={s.partnerId} shop={s} index={i} />
              ))}
            </div>
          )
        }
      </Async>
    </>
  );
}
