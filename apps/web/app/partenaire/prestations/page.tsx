'use client';

import { RequireApproved } from '@/components/partner/Locked';
import { Async, Badge, Card, Notice, PageHeader } from '@/components/ui';
import { formatMoney } from '@/domain';
import { usePartner } from '@/lib/partner';
import { useData } from '@/lib/providers';

export default function OfferingsPage() {
  const { partner } = usePartner();
  const query = useData(
    ['my-offerings', partner?.id],
    (s) => s.bookings.listOfferings(partner!.id),
    !!partner,
  );
  return (
    <>
      <PageHeader title="Prestations" subtitle="Les prestations publiées sur votre vitrine." />
      <RequireApproved>
        <div className="mb-4">
          <Notice>
            La modification des prestations sera bientôt disponible. Contactez le support pour un
            changement.
          </Notice>
        </div>
        <Async query={query}>
          {(list) => (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {list.map((o) => (
                <Card key={o.id}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{o.name}</p>
                    <Badge tone={o.isActive ? 'success' : 'neutral'}>
                      {o.isActive ? 'Publiée' : 'Masquée'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-text-secondary">{o.description}</p>
                  <p className="mt-2 text-sm font-medium">
                    {o.pricing.kind === 'quote'
                      ? 'Sur devis'
                      : `${o.pricing.kind === 'from' ? 'À partir de ' : ''}${formatMoney(o.pricing.price)}`}
                    {o.durationMinutes ? `, ${o.durationMinutes} min` : ''}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </Async>
      </RequireApproved>
    </>
  );
}
