'use client';

import { Megaphone, Plus } from 'lucide-react';
import { useState } from 'react';
import { RequireApproved } from '@/components/partner/Locked';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  EmptyState,
  Field,
  Modal,
  PageHeader,
} from '@/components/ui';
import { dateOf } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useAction, useData } from '@/lib/providers';

export default function PromotionsPage() {
  const { partner } = usePartner();
  const promotions = useData(['promotions'], (s) => s.partnerSpace.listPromotions());
  const products = useData(
    ['my-products', partner?.id],
    (s) => s.catalog.listProducts({ partnerId: partner!.id, pageSize: 200 }),
    !!partner,
  );
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'headline' | 'discount'>('headline');
  const [percent, setPercent] = useState('10');
  const [days, setDays] = useState('7');
  const [productIds, setProductIds] = useState<string[]>([]);
  const save = useAction(
    (s) =>
      s.partnerSpace.savePromotion({
        title: title.trim(),
        kind,
        discountPercent: kind === 'discount' ? Number(percent) : undefined,
        productIds,
        startsAt: new Date().toISOString(),
        endsAt: new Date(Date.now() + Number(days) * 86_400_000).toISOString(),
      }),
    { success: 'Promotion publiée', onSuccess: () => setAdding(false) },
  );
  const end = useAction((s, id: string) => s.partnerSpace.endPromotion(id), {
    success: 'Promotion terminée',
  });
  return (
    <>
      <PageHeader
        title="Promotions"
        subtitle="Tête d'affiche et réductions, visibles sur votre vitrine."
        actions={
          <Button icon={Plus} onClick={() => setAdding(true)}>
            Nouvelle promotion
          </Button>
        }
      />
      <RequireApproved>
        <Async query={promotions}>
          {(list) =>
            list.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Megaphone}
                  title="Aucune promotion"
                  action={<Button onClick={() => setAdding(true)}>Créer une promotion</Button>}
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {list.map((p) => {
                  const live = new Date(p.endsAt).getTime() > Date.now();
                  return (
                    <Card key={p.id}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold">{p.title}</p>
                        <Badge tone={live ? 'success' : 'neutral'}>
                          {live ? 'En cours' : 'Terminée'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-text-secondary">
                        {p.kind === 'discount'
                          ? `Réduction de ${p.discountPercent} %`
                          : "Tête d'affiche"}
                        , du {dateOf(p.startsAt)} au {dateOf(p.endsAt)}
                      </p>
                      <p className="text-sm text-text-secondary">
                        {p.productIds.length} article(s)
                      </p>
                      {live ? (
                        <Button
                          size="sm"
                          kind="secondary"
                          className="mt-3"
                          onClick={() => end.mutate(p.id)}
                        >
                          Terminer
                        </Button>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            )
          }
        </Async>
      </RequireApproved>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Nouvelle promotion"
        footer={
          <Button
            disabled={title.trim().length < 3 || productIds.length === 0}
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            Publier
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Chips
            label="Type"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'headline', label: "Tête d'affiche" },
              { value: 'discount', label: 'Réduction' },
            ]}
          />
          {kind === 'discount' ? (
            <Field
              label="Réduction (%)"
              inputMode="numeric"
              value={percent}
              onChange={(e) => setPercent(e.target.value.replace(/\D/g, ''))}
            />
          ) : null}
          <Field
            label="Durée (jours)"
            inputMode="numeric"
            value={days}
            onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))}
          />
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Articles concernés</legend>
            <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
              {(products.data?.results ?? [])
                .filter((p) => p.status === 'available')
                .map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-teal-700"
                      checked={productIds.includes(p.id)}
                      onChange={(e) =>
                        setProductIds((ids) =>
                          e.target.checked ? [...ids, p.id] : ids.filter((i) => i !== p.id),
                        )
                      }
                    />
                    {p.name}
                  </label>
                ))}
            </div>
          </fieldset>
        </div>
      </Modal>
    </>
  );
}
