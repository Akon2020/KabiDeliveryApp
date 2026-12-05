import { Package, Pencil, Plus, Route, Wrench } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Hero,
  IconButton,
  KeyValue,
  List,
  Row,
  Screen,
  Stepper,
  styles,
  T,
  Toggle,
} from '@/components/ui';
import {
  DELIVERY_STATUS,
  formatMoney,
  PRODUCT_STATUS,
  RIDE_STATUS,
  type Partner,
  type Product,
} from '@/domain';
import { go, useAction, useData } from '@/lib/app';
import { relativeDay } from '@/lib/helpers';
import { usePartner } from '@/lib/partner';

function ProductCard({ product }: { product: Product }) {
  const stock = useAction((s, value: number) => s.catalog.setStock(product.id, value));
  const online = useAction((s, value: boolean) =>
    value ? s.catalog.publishProduct(product.id) : s.catalog.withdrawProduct(product.id),
  );
  return (
    <Card style={{ gap: 12 }}>
      <View style={[styles.row, { gap: 10 }]}>
        <View style={{ flex: 1 }}>
          <T v="strong">{product.name}</T>
          <T v="small" color="secondary">
            {formatMoney(product.price)} · {product.category}
          </T>
        </View>
        <IconButton
          icon={Pencil}
          kind="muted"
          size={42}
          label={`Modifier ${product.name}`}
          onPress={() => go(`/product-form?id=${product.id}`)}
        />
      </View>
      <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}>
        {product.madeToOrder ? (
          <Badge label={`Sur commande, ${product.leadTimeMinutes} min`} tone="info" />
        ) : (
          <Stepper
            min={0}
            max={999}
            value={product.stock}
            label={`le stock de ${product.name}`}
            onChange={(v) => stock.mutate(v)}
          />
        )}
        <View style={[styles.row, { gap: 10 }]}>
          <T v="small" color="secondary">
            {product.status === 'available' ? 'En ligne' : PRODUCT_STATUS[product.status].label}
          </T>
          <Toggle
            label={`${product.name} en ligne`}
            value={product.status === 'available'}
            onChange={(v) => online.mutate(v)}
          />
        </View>
      </View>
    </Card>
  );
}

function Catalogue({ partner }: { partner: Partner }) {
  const query = useData(['my-products', partner.id], (s) =>
    s.catalog.listProducts({ partnerId: partner.id, pageSize: 200 }),
  );
  return (
    <>
      <Button title="Ajouter un article" icon={Plus} onPress={() => go('/product-form')} />
      <Async query={query}>
        {({ results }) =>
          results.length === 0 ? (
            <Hero icon={Package} title="Catalogue vide" text="Ajoutez votre premier article." />
          ) : (
            results.map((p) => <ProductCard key={p.id} product={p} />)
          )
        }
      </Async>
    </>
  );
}

function Services({ partner }: { partner: Partner }) {
  const query = useData(['my-offerings', partner.id], (s) => s.bookings.listOfferings(partner.id));
  return (
    <Async query={query}>
      {(list) =>
        list.length === 0 ? (
          <Hero icon={Wrench} title="Aucune prestation" />
        ) : (
          <List>
            {list.map((o) => (
              <Row
                key={o.id}
                icon={Wrench}
                title={o.name}
                subtitle={o.description}
                right={
                  <T v="small">
                    {o.pricing.kind === 'quote' ? 'Sur devis' : formatMoney(o.pricing.price)}
                  </T>
                }
              />
            ))}
          </List>
        )
      }
    </Async>
  );
}

function Jobs({ partner, rides }: { partner: Partner; rides: boolean }) {
  const query = useData(['my-jobs', partner.id], async (s) =>
    rides
      ? (await s.rides.listForDriver()).map((r) => ({
          id: r.id,
          path: `/drive/${r.id}`,
          title: `Vers ${r.destination.line}`,
          amount: r.fare,
          status: RIDE_STATUS[r.status],
          day: relativeDay(r.createdAt),
        }))
      : (await s.orders.listCourierDeliveries(partner.id)).map((d) => ({
          id: d.id,
          path: `/mission/${d.orderId}`,
          title: `Vers ${d.dropoff.line}`,
          amount: d.fee,
          status: DELIVERY_STATUS[d.status],
          day: d.history[0] ? relativeDay(d.history[0].at) : '',
        })),
  );
  return (
    <Async query={query}>
      {(jobs) =>
        jobs.length === 0 ? (
          <Hero icon={Route} title="Aucune opération" text="Votre historique arrive ici." />
        ) : (
          jobs.map((j) => (
            <Card key={j.id} onPress={() => go(j.path)} label={j.title} style={{ gap: 6 }}>
              <KeyValue strong label={j.title} value={j.amount} />
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <T v="small" color="secondary">
                  {j.day}
                </T>
                <Badge {...j.status} />
              </View>
            </Card>
          ))
        )
      }
    </Async>
  );
}

export default function OffersScreen() {
  const { query, family } = usePartner();
  const title = {
    commerce: 'Catalogue',
    services: 'Prestations',
    transport: 'Mes courses',
    delivery: 'Mes missions',
  }[family];
  return (
    <Screen tab title={title}>
      <Async query={query}>
        {({ partner }) =>
          family === 'commerce' ? (
            <Catalogue partner={partner} />
          ) : family === 'services' ? (
            <Services partner={partner} />
          ) : (
            <Jobs partner={partner} rides={family === 'transport'} />
          )
        }
      </Async>
    </Screen>
  );
}
