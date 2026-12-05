'use client';

import { Printer } from 'lucide-react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { Async, Badge, Button, Card, Divider, KeyValue, PageHeader } from '@/components/ui';
import { formatMoney } from '@/domain';
import { exactDate } from '@/lib/format';
import { useData } from '@/lib/providers';

const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export default function StatementPage() {
  const { mois } = useParams<{ mois: string }>();
  const query = useData(['statement', mois], (s) => s.partnerSpace.statement(mois));
  const label = MONTH.format(new Date(`${mois}-15`));
  return (
    <>
      <div className="no-print">
        <PageHeader
          title={`Relevé de ${label}`}
          crumbs={[
            { label: 'Paiements et relevés', href: '/partenaire/releves' },
            { label: label },
          ]}
          actions={
            <Button icon={Printer} onClick={() => window.print()}>
              Imprimer ou enregistrer en PDF
            </Button>
          }
        />
      </div>
      <Async query={query}>
        {(st) => (
          <Card className="mx-auto max-w-3xl print:border-0">
            <div className="flex items-start justify-between gap-4">
              <Image src="/logo-navy.png" alt="Kabi Delivery" width={110} height={56} />
              <div className="text-right text-sm">
                <p className="font-semibold">Relevé {st.reference}</p>
                <p className="text-text-secondary">{st.partnerName}</p>
                <p className="text-text-secondary">{label}</p>
              </div>
            </div>
            <Divider />
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-text-secondary">
                  <th className="py-2">Date</th>
                  <th className="py-2">Opération</th>
                  <th className="py-2 text-right">Montant</th>
                </tr>
              </thead>
              <tbody>
                {st.orders.map((o) => (
                  <tr key={o.id} className="border-b border-border">
                    <td className="py-2">{exactDate(o.createdAt)}</td>
                    <td className="py-2">Commande {o.reference}</td>
                    <td className="py-2 text-right">
                      {formatMoney(o.partnerOrders.reduce((n, p) => n + p.subtotal.amount, 0))}
                    </td>
                  </tr>
                ))}
                {st.rides.map((r) => (
                  <tr key={r.id} className="border-b border-border">
                    <td className="py-2">{exactDate(r.createdAt)}</td>
                    <td className="py-2">Course {r.reference}</td>
                    <td className="py-2 text-right">{formatMoney(r.fare)}</td>
                  </tr>
                ))}
                {st.orders.length + st.rides.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-text-secondary">
                      Aucune opération ce mois-ci.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            <Divider />
            <KeyValue strong label="Ventes brutes" value={formatMoney(st.sales)} />
            <KeyValue label="Commission Kabi" value={<Badge tone="warning">À compléter</Badge>} />
            <KeyValue label="Net à verser" value={<Badge tone="warning">À compléter</Badge>} />
            <p className="mt-4 text-xs text-text-secondary">
              Document de démonstration. Les commissions et frais seront calculés par le serveur.
            </p>
          </Card>
        )}
      </Async>
    </>
  );
}
