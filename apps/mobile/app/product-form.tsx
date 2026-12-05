import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Async, Button, Field, List, Notice, Row, Screen, Toggle } from '@/components/ui';
import { ACTIVITIES, productSchema, type Product, type z } from '@/domain';
import { back, useAction, useData } from '@/lib/app';
import { useForm } from '@/lib/helpers';
import { usePartner } from '@/lib/partner';

function ProductForm({ product }: { product?: Product }) {
  const { partner, activity } = usePartner();
  const form = useForm(productSchema, {
    name: product?.name ?? '',
    category: product?.category ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price.amount) : '',
    stock: product ? String(product.stock) : '',
    madeToOrder: product?.madeToOrder ?? false,
    leadTimeMinutes: String(product?.leadTimeMinutes ?? ''),
  });
  const save = useAction(
    (s, data: z.output<typeof productSchema>) =>
      product
        ? s.catalog.updateProduct(product.id, data)
        : s.catalog.createProduct(partner?.id ?? '', {
            ...data,
            sector: (activity && ACTIVITIES[activity].defaultSector) ?? 'other',
          }),
    { success: 'Article enregistré', onSuccess: () => back('/offers') },
  );
  const number = (text: string) => (text.trim() ? Number(text) : undefined);
  return (
    <>
      <Field label="Nom" {...form.bind('name')} />
      <Field label="Catégorie" placeholder="Par exemple : Plats" {...form.bind('category')} />
      <Field label="Description exacte" multiline {...form.bind('description')} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field
          label="Prix en FC"
          keyboardType="number-pad"
          style={{ flex: 1 }}
          {...form.bind('price')}
        />
        <Field
          label="Stock disponible"
          keyboardType="number-pad"
          style={{ flex: 1 }}
          {...form.bind('stock')}
        />
      </View>
      <List>
        <Row
          title="Préparé sur commande"
          right={
            <Toggle
              label="Préparé sur commande"
              value={form.values.madeToOrder}
              onChange={(v) => form.set('madeToOrder', v)}
            />
          }
        />
      </List>
      {form.values.madeToOrder ? (
        <Field
          label="Délai de préparation en minutes"
          keyboardType="number-pad"
          {...form.bind('leadTimeMinutes')}
        />
      ) : null}
      <Notice>
        Publiez uniquement un article que vous avez effectivement en stock ou pouvez préparer.
      </Notice>
      <Button
        title={product ? 'Enregistrer' : 'Ajouter'}
        loading={save.isPending}
        onPress={() =>
          form.submit((data) => save.mutate(data), {
            price: number(form.values.price),
            stock: number(form.values.stock),
            leadTimeMinutes: form.values.madeToOrder
              ? number(form.values.leadTimeMinutes)
              : undefined,
          })
        }
      />
    </>
  );
}

export default function ProductFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const query = useData(['product', id], (s) => s.catalog.getProduct(id ?? ''), !!id);
  return (
    <Screen title={id ? "Modifier l'article" : 'Nouvel article'}>
      {id ? <Async query={query}>{(p) => <ProductForm product={p} />}</Async> : <ProductForm />}
    </Screen>
  );
}
