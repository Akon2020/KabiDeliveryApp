'use client';

import { useParams } from 'next/navigation';
import { AddToCart, isComingSoon, SectorVisual } from '@/components/shop';
import { Async, Badge, Card, KeyValue, PageHeader, TextArea } from '@/components/ui';
import { formatMoney, PRODUCT_STATUS } from '@/domain';
import { cart, useCart } from '@/lib/cart';
import { useData } from '@/lib/providers';

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { items } = useCart();
  const query = useData(['product', id], async (s) => {
    const product = await s.catalog.getProduct(id);
    const partner = await s.partners.get(product.partnerId);
    return { product, partner };
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <Async query={query}>
        {({ product, partner }) => {
          const line = items.find((i) => i.productId === product.id);
          const open = partner.isAvailable && !partner.isPaused;
          return (
            <>
              <PageHeader
                title={product.name}
                crumbs={[
                  { label: 'Commerces', href: '/commerces' },
                  {
                    label: partner.displayName,
                    href: partner.storefrontSlug ? `/p/${partner.storefrontSlug}` : undefined,
                  },
                  { label: product.name },
                ]}
              />
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <SectorVisual sector={product.sector} className="h-72" />
                <div className="flex flex-col gap-4">
                  <p className="text-3xl font-semibold">{formatMoney(product.price)}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={PRODUCT_STATUS[product.status].tone}>
                      {PRODUCT_STATUS[product.status].label}
                    </Badge>
                    {product.madeToOrder ? (
                      <Badge tone="info">Préparé sur commande</Badge>
                    ) : (
                      <Badge>{product.stock} en stock</Badge>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary">{product.description}</p>
                  <Card>
                    <KeyValue label="Catégorie" value={product.category} />
                    {product.portion ? <KeyValue label="Portion" value={product.portion} /> : null}
                    {product.leadTimeMinutes ? (
                      <KeyValue label="Délai annoncé" value={`${product.leadTimeMinutes} min`} />
                    ) : null}
                    <KeyValue
                      label="Allergènes connus"
                      value={
                        product.allergens?.length ? product.allergens.join(', ') : 'Non renseignés'
                      }
                    />
                  </Card>
                  <div className="flex items-center gap-3">
                    <AddToCart
                      product={product}
                      partnerName={partner.displayName}
                      cityId={partner.cityId}
                      disabled={!open || isComingSoon(product.sector)}
                    />
                    {line ? (
                      <span className="text-sm text-text-secondary">
                        {formatMoney(line.quantity * line.unitPrice)}
                      </span>
                    ) : null}
                  </div>
                  {line ? (
                    <TextArea
                      label="Note pour le commerce (facultatif)"
                      rows={2}
                      value={line.note ?? ''}
                      onChange={(e) => cart.setNote(product.id, e.target.value)}
                      hint="Par exemple : sans piment. Toute substitution vous sera demandée avant."
                    />
                  ) : null}
                </div>
              </div>
            </>
          );
        }}
      </Async>
    </div>
  );
}
