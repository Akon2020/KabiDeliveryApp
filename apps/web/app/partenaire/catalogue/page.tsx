'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { RequireApproved } from '@/components/partner/Locked';
import {
  Async,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Field,
  Modal,
  Notice,
  PageHeader,
  TextArea,
} from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { ACTIVITIES, formatMoney, PRODUCT_STATUS, productSchema, type Product } from '@/domain';
import { useForm } from '@/lib/form';
import { usePartner } from '@/lib/partner';
import { useAction, useData } from '@/lib/providers';

function StockCell({ product }: { product: Product }) {
  const [value, setValue] = useState(String(product.stock));
  const save = useAction((s) => s.catalog.setStock(product.id, Number(value)), {
    success: 'Stock mis à jour',
  });
  if (product.madeToOrder) return <Badge tone="info">Sur commande</Badge>;
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(undefined);
      }}
    >
      <label>
        <span className="sr-only">Stock de {product.name}</span>
        <input
          value={value}
          inputMode="numeric"
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          className="h-9 w-20 rounded-lg border border-border bg-surface px-2 text-sm"
        />
      </label>
      {value !== String(product.stock) ? (
        <Button size="sm" type="submit" kind="secondary" loading={save.isPending}>
          OK
        </Button>
      ) : null}
    </form>
  );
}

function ProductModal({
  product,
  partnerId,
  onClose,
}: {
  product: Product | null;
  partnerId: string;
  onClose: () => void;
}) {
  const { activity } = usePartner();
  const form = useForm(productSchema, {
    name: product?.name ?? '',
    category: product?.category ?? '',
    description: product?.description ?? '',
    price: String(product?.price.amount ?? ''),
    stock: String(product?.stock ?? ''),
    portion: product?.portion ?? '',
    leadTimeMinutes: String(product?.leadTimeMinutes ?? ''),
    allergens: product?.allergens?.join(', ') ?? '',
  });
  const [madeToOrder, setMadeToOrder] = useState(product?.madeToOrder ?? false);
  const save = useAction(
    (s, data: ReturnType<typeof productSchema.parse>) =>
      product
        ? s.catalog.updateProduct(product.id, data)
        : s.catalog.createProduct(partnerId, {
            ...data,
            sector: (activity && ACTIVITIES[activity].defaultSector) ?? 'other',
          }),
    { success: product ? 'Article modifié' : 'Article ajouté', onSuccess: onClose },
  );
  const number = (text: string) => (text.trim() ? Number(text) : undefined);
  const submit = () =>
    form.submit((d) => save.mutate(d), {
      price: number(form.values.price),
      stock: number(form.values.stock) ?? (madeToOrder ? 0 : undefined),
      madeToOrder,
      leadTimeMinutes: number(form.values.leadTimeMinutes),
      portion: form.values.portion.trim() || undefined,
      allergens: form.values.allergens.trim()
        ? form.values.allergens
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean)
        : undefined,
    });
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={product ? `Modifier ${product.name}` : 'Ajouter un article'}
      footer={
        <>
          <Button kind="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            {product ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {!product ? (
          <div className="md:col-span-2">
            <Notice>
              N&apos;ajoutez qu&apos;un produit effectivement en stock : la quantité affichée doit
              correspondre au stock réellement disponible.
            </Notice>
          </div>
        ) : null}
        <Field label="Nom" {...form.bind('name')} />
        <Field label="Catégorie" placeholder="Par exemple : Plats" {...form.bind('category')} />
        <TextArea
          className="md:col-span-2"
          label="Description exacte"
          rows={3}
          {...form.bind('description')}
        />
        <Field label="Prix en FC" inputMode="numeric" {...form.bind('price')} />
        <Field label="Stock disponible" inputMode="numeric" {...form.bind('stock')} />
        <div className="md:col-span-2">
          <Checkbox checked={madeToOrder} onChange={setMadeToOrder}>
            Article préparé ou fabriqué sur commande
          </Checkbox>
        </div>
        <Field
          label="Délai de préparation (minutes)"
          inputMode="numeric"
          hint={madeToOrder ? 'Obligatoire pour un article sur commande.' : undefined}
          {...form.bind('leadTimeMinutes')}
        />
        <Field label="Portion (facultatif)" {...form.bind('portion')} />
        <Field
          className="md:col-span-2"
          label="Allergènes connus (séparés par des virgules)"
          {...form.bind('allergens')}
        />
      </div>
    </Modal>
  );
}

export default function CatalogPage() {
  const { partner } = usePartner();
  const query = useData(
    ['my-products', partner?.id],
    (s) => s.catalog.listProducts({ partnerId: partner!.id, pageSize: 200 }),
    !!partner,
  );
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [withdrawing, setWithdrawing] = useState<Product>();
  const withdraw = useAction((s, id: string) => s.catalog.withdrawProduct(id), {
    success: 'Article retiré',
    onSuccess: () => setWithdrawing(undefined),
  });
  const publish = useAction((s, id: string) => s.catalog.publishProduct(id), {
    success: 'Article remis en ligne',
  });
  return (
    <>
      <PageHeader
        title="Catalogue et stock"
        subtitle="Ajouter publie un article en stock, Retirer le rend indisponible aux nouvelles commandes."
        actions={
          <Button icon={Plus} onClick={() => setEditing('new')} disabled={!partner}>
            Ajouter
          </Button>
        }
      />
      <RequireApproved>
        <Async query={query}>
          {(page) => (
            <DataTable
              label="Articles"
              rows={page.results}
              rowKey={(p) => p.id}
              search={(p) => `${p.name} ${p.category}`}
              filters={[
                {
                  key: 'status',
                  label: 'Tous les statuts',
                  options: (['available', 'withdrawn', 'out_of_stock'] as const).map((s) => ({
                    value: s,
                    label: PRODUCT_STATUS[s].label,
                  })),
                  match: (p, v) => p.status === v,
                },
                {
                  key: 'category',
                  label: 'Toutes les catégories',
                  options: [...new Set(page.results.map((p) => p.category))].map((c) => ({
                    value: c,
                    label: c,
                  })),
                  match: (p, v) => p.category === v,
                },
              ]}
              columns={[
                {
                  key: 'name',
                  header: 'Article',
                  sort: (p) => p.name,
                  render: (p) => (
                    <button
                      type="button"
                      className="text-left hover:text-link"
                      onClick={() => setEditing(p)}
                    >
                      <span className="block font-medium">{p.name}</span>
                      <span className="block text-xs text-text-secondary">{p.category}</span>
                    </button>
                  ),
                },
                {
                  key: 'price',
                  header: 'Prix',
                  render: (p) => formatMoney(p.price),
                  sort: (p) => p.price.amount,
                },
                {
                  key: 'stock',
                  header: 'Stock',
                  render: (p) => <StockCell key={p.stock} product={p} />,
                  sort: (p) => p.stock,
                },
                {
                  key: 'status',
                  header: 'Statut',
                  render: (p) => (
                    <Badge tone={PRODUCT_STATUS[p.status].tone}>
                      {PRODUCT_STATUS[p.status].label}
                    </Badge>
                  ),
                },
                {
                  key: 'action',
                  header: 'Action',
                  render: (p) =>
                    p.status === 'available' ? (
                      <Button size="sm" kind="secondary" onClick={() => setWithdrawing(p)}>
                        Retirer
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        kind="secondary"
                        loading={publish.isPending && publish.variables === p.id}
                        onClick={() => publish.mutate(p.id)}
                      >
                        Remettre en ligne
                      </Button>
                    ),
                },
              ]}
            />
          )}
        </Async>
      </RequireApproved>
      {editing && partner ? (
        <ProductModal
          product={editing === 'new' ? null : editing}
          partnerId={partner.id}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={!!withdrawing}
        onClose={() => setWithdrawing(undefined)}
        onConfirm={() => withdrawing && withdraw.mutate(withdrawing.id)}
        loading={withdraw.isPending}
        title={`Retirer ${withdrawing?.name ?? ''}`}
        text="L'article devient indisponible aux nouvelles commandes. Remettez-le en ligne après avoir vérifié le stock."
        confirmLabel="Retirer"
      />
    </>
  );
}
