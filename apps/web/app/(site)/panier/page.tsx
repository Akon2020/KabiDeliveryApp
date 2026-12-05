'use client';

import { Route, ShoppingBag, Store } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AddressPicker, toSnapshot } from '@/components/AddressPicker';
import { PaymentChoice } from '@/components/PaymentChoice';
import { SectorVisual } from '@/components/shop';
import {
  Async,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  KeyValue,
  Notice,
  PageHeader,
  SimulationNote,
  Stepper,
  TextArea,
} from '@/components/ui';
import { formatMoney, getCity, type PaymentMethod, type SavedAddress } from '@/domain';
import { cart, cartByShop, useCart } from '@/lib/cart';
import { useAction, useApp, useData } from '@/lib/providers';

export default function CartPage() {
  const router = useRouter();
  const { user } = useApp();
  const { items, cityId } = useCart();
  const shops = cartByShop(items);
  const lines = items.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  const client = user?.role === 'client';
  const wallets = useData(['wallets'], (s) => s.account.listWallets(), client);
  const addresses = useData(['addresses'], (s) => s.account.listAddresses(), client);
  const estimate = useData(['estimate', lines], (s) => s.orders.estimate(lines), lines.length > 0);
  const [picked, setPicked] = useState<PaymentMethod>();
  const [address, setAddress] = useState<SavedAddress>();
  const [notes, setNotes] = useState('');
  const method = picked ?? wallets.data?.find((w) => w.isDefault)?.method ?? 'mpesa';
  const chosen = address ?? addresses.data?.find((a) => a.isDefault && a.cityId === cityId);

  const order = useAction(
    (s) => {
      if (!chosen) throw new Error('Choisissez une adresse de livraison.');
      const itemNotes = items.filter((i) => i.note).map((i) => `${i.name} : ${i.note}`);
      return s.orders.create({
        lines,
        deliveryAddress: toSnapshot(chosen),
        paymentMethod: method,
        notes: [...itemNotes, notes.trim()].filter(Boolean).join('. ') || undefined,
        channel: 'web',
      });
    },
    {
      onSuccess: (created) => {
        cart.clear();
        router.push(
          created.status === 'payment_pending'
            ? `/paiement/${created.id}`
            : `/compte/commandes/${created.id}?confirmee=1`,
        );
      },
    },
  );

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <PageHeader title="Mon panier" />
        <Card>
          <EmptyState
            icon={ShoppingBag}
            title="Votre panier est vide"
            text="Ajoutez des articles d'un ou plusieurs commerces de la même ville : un seul coursier vous livre tout."
            action={<Button href="/commerces">Explorer les commerces</Button>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <PageHeader
        title="Panier et paiement"
        subtitle={`Livraison à ${getCity(cityId ?? '')?.name ?? ''}`}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          <Card title="Articles">
            <div className="flex flex-col gap-5">
              {shops.map((shop, index) => (
                <div key={shop.id}>
                  <p className="mb-2 flex items-center gap-2 font-medium">
                    <Store className="size-4 text-link" aria-hidden />
                    {shop.name}
                    <Badge tone="brand">Arrêt {index + 1}</Badge>
                  </p>
                  <ul className="divide-y divide-border">
                    {shop.items.map((item) => (
                      <li key={item.productId} className="flex items-center gap-3 py-3">
                        <SectorVisual sector="other" index={index} className="size-12 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/produits/${item.productId}`}
                            className="font-medium hover:text-link"
                          >
                            {item.name}
                          </Link>
                          <p className="text-sm text-text-secondary">
                            {formatMoney(item.unitPrice)}
                          </p>
                          {item.note ? (
                            <p className="text-xs text-text-secondary">Note : {item.note}</p>
                          ) : null}
                        </div>
                        <Stepper
                          value={item.quantity}
                          max={item.max}
                          label={item.name}
                          onChange={(q) => cart.change(item.productId, q)}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
          {shops.length > 1 ? (
            <Notice icon={Route}>
              {shops.length} points d&apos;enlèvement : un seul coursier passe chez chaque commerce,
              puis chez vous. Chaque commerce confirme sa part ; si l&apos;un refuse, ses articles
              sont retirés et le montant est recalculé.
            </Notice>
          ) : null}
          {client ? (
            <>
              <Card title="Adresse de livraison">
                <AddressPicker
                  value={chosen?.id}
                  onChange={setAddress}
                  cityId={cityId ?? undefined}
                />
              </Card>
              <Card title="Paiement">
                <PaymentChoice value={method} onChange={setPicked} />
              </Card>
              <Card title="Instructions">
                <TextArea
                  label="Pour le coursier (facultatif)"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Portail bleu, appeler en arrivant..."
                />
              </Card>
            </>
          ) : null}
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <Card title="Récapitulatif">
            <Async query={estimate} rows={2}>
              {(e) => (
                <>
                  <KeyValue label="Sous-total" value={e.subtotal} />
                  <KeyValue
                    label={`Livraison, ${e.pickupCount} arrêt${e.pickupCount > 1 ? 's' : ''}`}
                    value={e.deliveryFee}
                  />
                  <Divider />
                  <KeyValue strong label="Total estimé" value={e.total} />
                </>
              )}
            </Async>
            <div className="mt-4">
              {client ? (
                <Button
                  block
                  size="lg"
                  disabled={!chosen || !estimate.data}
                  loading={order.isPending}
                  onClick={() => order.mutate(undefined)}
                >
                  {method === 'cash' ? 'Commander' : 'Payer et commander'}
                  {estimate.data ? `, ${formatMoney(estimate.data.total)}` : ''}
                </Button>
              ) : user ? (
                <Notice tone="warning">La commande est réservée aux comptes clients.</Notice>
              ) : (
                <Button block size="lg" href="/connexion?suite=/panier">
                  Se connecter pour commander
                </Button>
              )}
            </div>
            <div className="mt-3">
              <SimulationNote>Frais de démonstration, calculés sans serveur.</SimulationNote>
            </div>
          </Card>
          <Button kind="ghost" onClick={() => cart.clear()}>
            Vider le panier
          </Button>
        </aside>
      </div>
    </div>
  );
}
