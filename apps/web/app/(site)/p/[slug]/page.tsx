'use client';

import { CalendarDays, Clock, MapPin, MessageSquare, Share2, ShoppingBag } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { BookingPanel } from '@/components/booking';
import { FavoriteButton, isComingSoon, ProductRow, Rating, SectorVisual } from '@/components/shop';
import { Async, Badge, Button, Card, Chips, Notice, PageHeader } from '@/components/ui';
import { formatMoney, SECTOR_LABELS } from '@/domain';
import { cartByShop, cartCount, cartTotal, useCart } from '@/lib/cart';
import { placeOf, relativeDay } from '@/lib/format';
import { useApp, useData } from '@/lib/providers';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const { showToast } = useApp();
  const { items } = useCart();
  const [category, setCategory] = useState('all');
  const query = useData(['storefront', slug], async (s) => {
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

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: query.data?.shop.name, url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url);
      showToast('Lien de la vitrine copié');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <Async query={query} rows={5}>
        {({ shop, partner, products, reviews }) => {
          const services = shop.sector === 'services';
          const soon = isComingSoon(shop.sector);
          const open = partner.isAvailable && !partner.isPaused;
          const categories = [...new Set(products.map((p) => p.category))];
          const visible = products.filter((p) => category === 'all' || p.category === category);
          const here = items.filter((i) => i.partnerId === partner.id);
          return (
            <>
              <PageHeader
                title={shop.name}
                subtitle={shop.tagline}
                crumbs={[
                  {
                    label: services ? 'Prestataires' : 'Commerces',
                    href: services ? '/prestataires' : '/commerces',
                  },
                  { label: shop.name },
                ]}
                actions={
                  <>
                    <FavoriteButton partnerId={partner.id} />
                    <Button kind="secondary" icon={Share2} onClick={() => void share()}>
                      Partager
                    </Button>
                  </>
                }
              />
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
                <div className="flex min-w-0 flex-col gap-6">
                  <SectorVisual sector={shop.sector} className="h-44" />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Card>
                      {partner.ratingAverage ? (
                        <Rating value={partner.ratingAverage} count={partner.ratingCount} />
                      ) : (
                        <span className="text-sm">Pas encore d&apos;avis</span>
                      )}
                    </Card>
                    <Card>
                      <p className="flex items-center gap-2 text-sm">
                        <Clock className="size-4 text-text-secondary" aria-hidden />
                        <span
                          className={
                            open ? 'font-medium text-success-700' : 'font-medium text-warning'
                          }
                        >
                          {open ? 'Ouvert' : partner.isPaused ? 'En pause' : 'Fermé'}
                        </span>
                      </p>
                    </Card>
                    <Card>
                      <p className="flex items-center gap-2 text-sm">
                        <MapPin className="size-4 text-text-secondary" aria-hidden />
                        {placeOf({ districtId: shop.districtId, cityId: shop.cityId })}
                      </p>
                    </Card>
                  </div>
                  {shop.description ? (
                    <p className="text-sm text-text-secondary">{shop.description}</p>
                  ) : null}
                  {soon ? (
                    <Notice tone="warning">
                      La commande en pharmacie sera bientôt disponible. Les produits sont présentés
                      à titre d&apos;information.
                    </Notice>
                  ) : null}
                  {services ? (
                    <BookingPanel partnerId={partner.id} partnerName={shop.name} />
                  ) : (
                    <Card title="Catalogue" padded>
                      {categories.length > 1 ? (
                        <div className="mb-3">
                          <Chips
                            label="Catégorie"
                            value={category}
                            onChange={setCategory}
                            options={[
                              { value: 'all', label: 'Tout' },
                              ...categories.map((c) => ({ value: c, label: c })),
                            ]}
                          />
                        </div>
                      ) : null}
                      <div className="divide-y divide-border">
                        {visible.map((p) => (
                          <ProductRow
                            key={p.id}
                            product={p}
                            partnerName={shop.name}
                            cityId={shop.cityId}
                            disabled={soon || !open}
                          />
                        ))}
                      </div>
                      {!open && !soon ? (
                        <p className="mt-3 text-sm text-text-secondary">
                          Ce commerce ne prend pas de commande pour le moment.
                        </p>
                      ) : null}
                    </Card>
                  )}
                  <Card title={`Avis clients (${reviews.length})`}>
                    {reviews.length === 0 ? (
                      <p className="text-sm text-text-secondary">
                        Les avis sont publiés par des clients ayant terminé une commande.
                      </p>
                    ) : (
                      <ul className="flex flex-col divide-y divide-border">
                        {reviews.slice(0, 6).map((r) => (
                          <li key={r.id} className="py-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-medium">{r.authorName}</span>
                              <span className="text-xs text-text-secondary">
                                {relativeDay(r.createdAt)}
                              </span>
                            </div>
                            <Rating value={r.rating} />
                            {r.comment ? <p className="mt-1 text-sm">{r.comment}</p> : null}
                            {r.reply ? (
                              <p className="mt-2 flex gap-2 rounded-lg bg-surface-muted p-2 text-sm">
                                <MessageSquare className="mt-0.5 size-4 shrink-0" aria-hidden />
                                {r.reply}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </div>
                <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
                  {services ? null : (
                    <Card title="Votre panier">
                      {here.length === 0 ? (
                        <p className="text-sm text-text-secondary">
                          Ajoutez des articles. Vous pouvez commander dans plusieurs commerces de la
                          même ville.
                        </p>
                      ) : (
                        <>
                          <p className="text-sm">
                            {cartCount(here)} article{cartCount(here) > 1 ? 's' : ''} ici,{' '}
                            {formatMoney(cartTotal(here))}
                          </p>
                          {cartByShop(items).length > 1 ? (
                            <p className="mt-1 text-xs text-text-secondary">
                              {cartByShop(items).length} commerces dans le panier
                            </p>
                          ) : null}
                          <Button href="/panier" block className="mt-4" icon={ShoppingBag}>
                            Voir le panier, {formatMoney(cartTotal(items))}
                          </Button>
                        </>
                      )}
                    </Card>
                  )}
                  <Card title="Horaires">
                    <ul className="flex flex-col gap-1 text-sm">
                      {partner.openingHours.map((h) => (
                        <li key={h.day} className="flex justify-between">
                          <span className="text-text-secondary">{DAYS[h.day]}</span>
                          <span>
                            {h.opensAt} à {h.closesAt}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                  <Card>
                    <p className="flex items-center gap-2 text-sm">
                      <CalendarDays className="size-4 text-text-secondary" aria-hidden />
                      {SECTOR_LABELS[shop.sector]}
                    </p>
                    <Badge className="mt-2" tone="neutral">
                      Vitrine de démonstration
                    </Badge>
                  </Card>
                </aside>
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
