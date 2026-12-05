'use client';

import { ClipboardList, Star, TrendingUp, Wallet } from 'lucide-react';
import Link from 'next/link';
import { BarChart, compactFc, dayLabel } from '@/components/BarChart';
import {
  BookingRequests,
  DeliveryRequests,
  RideRequests,
} from '@/components/partner/OtherRequests';
import { ShopRequests } from '@/components/partner/ShopRequests';
import { TermsBanner } from '@/components/partner/TermsBanner';
import {
  Async,
  Badge,
  Button,
  Card,
  LoadingRows,
  PageHeader,
  StatCard,
  Toggle,
} from '@/components/ui';
import { ACTIVITIES, formatMoney, PARTNER_STATUS } from '@/domain';
import { dayOf } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useAction, useData, useUser } from '@/lib/providers';

export default function PartnerDashboard() {
  const user = useUser();
  const { partner, family, approved, activity } = usePartner();
  const stats = useData(['partner-stats', 7], (s) => s.partnerSpace.stats(7), approved);
  const products = useData(
    ['my-products', partner?.id],
    (s) => s.catalog.listProducts({ partnerId: partner!.id, pageSize: 200 }),
    approved && family === 'commerce',
  );
  const available = useAction(
    (s, value: boolean) => s.partners.setAvailability(partner!.id, value),
    { success: 'Disponibilité mise à jour' },
  );
  if (!partner) return <LoadingRows rows={4} />;

  if (!approved) {
    return (
      <>
        <PageHeader
          title={`Bonjour ${user.firstName}`}
          subtitle={`${partner.displayName}, ${activity ? ACTIVITIES[activity].label : ''}`}
        />
        <Card>
          <p className="text-sm text-text-secondary">État du dossier</p>
          <p className="mt-1 text-xl font-semibold">{PARTNER_STATUS[partner.status].label}</p>
          <p className="mt-2 text-sm text-text-secondary">
            Kabi vérifie votre dossier avant d&apos;activer votre compte. Vous serez notifié à
            chaque étape.
          </p>
          <Button className="mt-4" href="/partenaire/dossier">
            Suivre mon dossier
          </Button>
        </Card>
      </>
    );
  }

  const today = stats.data?.series.at(-1);
  const watch = (products.data?.results ?? []).filter(
    (p) => p.status !== 'available' || (!p.madeToOrder && p.stock <= 3),
  );
  return (
    <>
      <PageHeader
        title={`Bonjour ${user.firstName}`}
        subtitle={`${dayOf(new Date().toISOString())}, données simulées`}
        actions={
          <div className="rounded-2xl border border-border bg-surface px-4">
            <Toggle
              label={
                family === 'commerce' || family === 'services'
                  ? 'Ouvert aux commandes'
                  : 'Disponible'
              }
              checked={partner.isAvailable}
              onChange={(v) => available.mutate(v)}
            />
          </div>
        }
      />
      <TermsBanner />
      <Async query={stats} rows={1}>
        {(s) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl bg-navy p-5 text-white">
              <p className="text-sm text-white/80">Ventes du jour</p>
              <p className="mt-1 text-2xl font-semibold">{formatMoney(today?.sales ?? 0)}</p>
            </div>
            <StatCard label="Opérations du jour" value={today?.orders ?? 0} icon={ClipboardList} />
            <StatCard
              label="Note moyenne"
              value={s.rating ? s.rating.toFixed(1).replace('.', ',') : 'Aucune'}
              hint={`${partner.ratingCount} avis`}
              icon={Star}
              tone="warning"
              href="/partenaire/avis"
            />
            <StatCard
              label="Sur 7 jours"
              value={formatMoney(s.sales)}
              hint={`${s.orders} opérations`}
              icon={TrendingUp}
              href="/partenaire/releves"
            />
          </div>
        )}
      </Async>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card
          title={family === 'commerce' ? 'Nouvelles commandes' : 'Demandes'}
          action={
            <Link href="/partenaire/demandes" className="text-sm text-link">
              Tout voir
            </Link>
          }
        >
          {family === 'commerce' ? (
            <ShopRequests partner={partner} limit={2} />
          ) : family === 'services' ? (
            <BookingRequests />
          ) : family === 'transport' ? (
            <RideRequests partner={partner} />
          ) : (
            <DeliveryRequests partner={partner} />
          )}
        </Card>
        <div className="flex flex-col gap-6">
          <Card title="Ventes de la semaine">
            <Async query={stats} rows={2}>
              {(s) => (
                <BarChart
                  label="Ventes des 7 derniers jours"
                  points={s.series.map((p) => ({ label: dayLabel(p.date), value: p.sales }))}
                  format={compactFc}
                />
              )}
            </Async>
          </Card>
          {family === 'commerce' ? (
            <Card
              title="Stock à surveiller"
              action={
                <Link href="/partenaire/catalogue" className="text-sm text-link">
                  Catalogue
                </Link>
              }
            >
              {watch.length === 0 ? (
                <p className="text-sm text-text-secondary">Aucun article à surveiller.</p>
              ) : (
                <ul className="flex flex-col gap-2 text-sm">
                  {watch.slice(0, 6).map((p) => (
                    <li key={p.id} className="flex justify-between gap-3">
                      <span>{p.name}</span>
                      {p.status === 'available' ? (
                        <Badge tone="warning">{p.stock} restant(s)</Badge>
                      ) : (
                        <Badge tone="danger">Retiré</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}
          <Card>
            <p className="flex items-center gap-2 text-sm font-medium">
              <Wallet className="size-4 text-link" aria-hidden />
              Relevés mensuels
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              Consultez et imprimez vos relevés d&apos;opérations.
            </p>
            <Button className="mt-3" size="sm" kind="secondary" href="/partenaire/releves">
              Ouvrir
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
