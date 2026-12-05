'use client';

import { RequireApproved } from '@/components/partner/Locked';
import {
  BookingRequests,
  DeliveryRequests,
  RideRequests,
} from '@/components/partner/OtherRequests';
import { ShopRequests } from '@/components/partner/ShopRequests';
import { TermsBanner } from '@/components/partner/TermsBanner';
import { Async, Badge, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  formatMoney,
  PARTNER_ORDER_STATUS,
  PARTNER_ORDER_STATUS as S,
  type PartnerOrderStatus,
} from '@/domain';
import { exactDate } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useData } from '@/lib/providers';

const TITLES = {
  commerce: 'Commandes',
  services: 'Réservations et devis',
  transport: 'Courses',
  delivery: 'Livraisons',
};

function History({ partnerId }: { partnerId: string }) {
  const query = useData(['partner-orders', partnerId], (s) =>
    s.orders.listForPartner(partnerId, { pageSize: 100 }),
  );
  return (
    <Async query={query}>
      {({ results }) => {
        const rows = results.flatMap((o) => {
          const part = o.partnerOrders.find((p) => p.partnerId === partnerId);
          return part ? [{ order: o, part }] : [];
        });
        return (
          <DataTable
            label="Historique des commandes"
            rows={rows}
            rowKey={(r) => r.part.id}
            search={(r) => `${r.order.reference} ${r.order.clientName}`}
            filters={[
              {
                key: 'status',
                label: 'Tous les statuts',
                options: (Object.keys(S) as PartnerOrderStatus[]).map((k) => ({
                  value: k,
                  label: S[k].label,
                })),
                match: (r, v) => r.part.status === v,
              },
            ]}
            columns={[
              {
                key: 'ref',
                header: 'Référence',
                className: 'whitespace-nowrap',
                render: (r) => <span className="font-medium">{r.order.reference}</span>,
                sort: (r) => r.order.reference,
              },
              {
                key: 'date',
                header: 'Reçue le',
                render: (r) => exactDate(r.order.createdAt),
                sort: (r) => r.order.createdAt,
              },
              { key: 'client', header: 'Client', render: (r) => r.order.clientName },
              {
                key: 'amount',
                header: 'Montant',
                render: (r) => formatMoney(r.part.subtotal),
                sort: (r) => r.part.subtotal.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (r) => (
                  <Badge tone={PARTNER_ORDER_STATUS[r.part.status].tone}>
                    {PARTNER_ORDER_STATUS[r.part.status].label}
                  </Badge>
                ),
              },
            ]}
          />
        );
      }}
    </Async>
  );
}

export default function RequestsPage() {
  const { partner, family } = usePartner();
  return (
    <>
      <PageHeader
        title={TITLES[family]}
        subtitle="Acceptez ou refusez chaque demande dans le délai prévu pour votre service."
      />
      <RequireApproved>
        <TermsBanner />
        {partner ? (
          family === 'commerce' ? (
            <div className="flex flex-col gap-8">
              <ShopRequests partner={partner} />
              <section>
                <h2 className="mb-3 font-semibold">Historique</h2>
                <History partnerId={partner.id} />
              </section>
            </div>
          ) : family === 'services' ? (
            <BookingRequests />
          ) : family === 'transport' ? (
            <RideRequests partner={partner} />
          ) : (
            <DeliveryRequests partner={partner} />
          )
        ) : null}
      </RequireApproved>
    </>
  );
}
