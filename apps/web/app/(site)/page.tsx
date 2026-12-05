'use client';

import {
  ArrowRight,
  Bike,
  Car,
  CreditCard,
  MapPin,
  Package,
  Route,
  ShieldCheck,
  ShoppingBag,
  Soup,
  Store,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Chips, cx, IconTile, LoadingRows, Select } from '@/components/ui';
import { StorefrontCard } from '@/components/shop';
import { CITIES } from '@/domain';
import { useCity } from '@/lib/city';
import { useApp, useData } from '@/lib/providers';

const SERVICES = [
  {
    icon: ShoppingBag,
    tone: 'navy' as const,
    title: 'Commerces et restaurants',
    text: 'Commandez chez plusieurs commerces, un seul coursier livre tout.',
    href: '/commerces',
  },
  {
    icon: Bike,
    tone: 'brand' as const,
    title: 'Trajets',
    text: 'Moto, taxi, tricycle ou minibus. Tarif annoncé avant le départ.',
    href: '/course',
  },
  {
    icon: Package,
    tone: 'warning' as const,
    title: 'Colis',
    text: 'Un coursier récupère et remet votre colis, avec un code de remise.',
    href: '/colis',
  },
  {
    icon: Wrench,
    tone: 'navy' as const,
    title: 'Prestataires',
    text: 'Électriciens, plombiers, coiffeurs. Réservez un créneau ou demandez un devis.',
    href: '/prestataires',
  },
];

const STEPS = [
  { title: 'Choisissez', text: 'Un plat, un article, un trajet ou un service, dans votre ville.' },
  {
    title: 'Payez comme vous voulez',
    text: 'M-Pesa, Airtel Money, Orange Money ou espèces à la remise.',
  },
  { title: 'Suivez chaque étape', text: 'Du commerce à votre porte, avec le statut à jour.' },
];

const PROMISES = [
  {
    icon: ShieldCheck,
    title: 'Code de remise',
    text: "Votre commande n'est remise qu'avec votre code.",
  },
  { icon: CreditCard, title: 'Mobile money ou espèces', text: 'Payez au moment qui vous arrange.' },
  { icon: Route, title: 'Suivi à chaque étape', text: 'Du commerce à votre porte.' },
  { icon: MapPin, title: '4 villes', text: 'Kinshasa, Goma, Bukavu et Bunia.' },
];

const DESTINATIONS = {
  order: '/commerces',
  ride: '/course',
  parcel: '/colis',
  service: '/prestataires',
};

export default function HomePage() {
  const router = useRouter();
  const { user } = useApp();
  const [cityId, setCity] = useCity();
  const [intent, setIntent] = useState<keyof typeof DESTINATIONS>('order');
  const shops = useData(['home-shops', cityId], (s) =>
    s.catalog.listStorefronts({ cityId, pageSize: 8 }),
  );
  const featured = (shops.data?.results ?? []).filter((s) => s.sector !== 'services').slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6">
      <title>Kabi Delivery : commandes, trajets, colis et services</title>
      <section className="mt-6 grid grid-cols-1 gap-8 rounded-[28px] bg-navy px-6 py-10 text-white md:px-12 md:py-14 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
            <MapPin className="size-3.5" aria-hidden /> Kinshasa, Goma, Bukavu, Bunia
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            Vos commandes, vos trajets et vos colis, dans une seule application.
          </h1>
          <p className="mt-4 max-w-xl text-white/85">
            Commandez chez vos commerces préférés, déplacez-vous en moto ou en taxi, envoyez un
            colis ou réservez un prestataire.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/commerces" kind="secondary" size="lg" className="border-0">
              Commander maintenant
            </Button>
            <Button href="/course" kind="teal" size="lg" icon={Bike}>
              Demander une course
            </Button>
          </div>
        </div>
        <div className="rounded-3xl bg-surface p-6 text-text shadow-xl">
          <Chips
            label="Que voulez-vous faire ?"
            value={intent}
            onChange={setIntent}
            options={[
              { value: 'order', label: 'Commander' },
              { value: 'ride', label: 'Trajet' },
              { value: 'parcel', label: 'Colis' },
              { value: 'service', label: 'Service' },
            ]}
          />
          <Select
            className="mt-5"
            label="Votre ville"
            value={cityId}
            onChange={setCity}
            options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Button
            block
            size="lg"
            className="mt-4"
            onClick={() => router.push(DESTINATIONS[intent])}
          >
            Voir ce qui est disponible
          </Button>
          {!user ? (
            <p className="mt-3 text-center text-sm text-text-secondary">
              Pas encore de compte ?{' '}
              <Link href="/inscription" className="text-link underline">
                Créer un compte
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Un service pour chaque besoin</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Tout est réuni dans votre espace Kabi, sur le web et sur mobile.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <Link
              key={s.title}
              href={s.href}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 hover:border-teal"
            >
              <IconTile icon={s.icon} tone={s.tone} />
              <p className="text-lg font-semibold">{s.title}</p>
              <p className="flex-1 text-sm text-text-secondary">{s.text}</p>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-link">
                Découvrir{' '}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid grid-cols-1 gap-8 rounded-3xl border border-border bg-surface p-8 lg:grid-cols-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Comment ça marche</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Trois étapes, que vous commandiez un repas ou un trajet.
          </p>
        </div>
        {STEPS.map((s, i) => (
          <div key={s.title}>
            <span className="flex size-10 items-center justify-center rounded-full bg-navy font-semibold text-white">
              {i + 1}
            </span>
            <p className="mt-3 font-semibold">{s.title}</p>
            <p className="mt-1 text-sm text-text-secondary">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Commerces appréciés à {CITIES.find((c) => c.id === cityId)?.name}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              Changez de ville dans le formulaire ci-dessus.
            </p>
          </div>
          <Link href="/commerces" className="text-sm font-medium text-link hover:underline">
            Tout voir
          </Link>
        </div>
        <div className="mt-6">
          {shops.data ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((shop, i) => (
                <StorefrontCard key={shop.partnerId} shop={shop} index={i} />
              ))}
            </div>
          ) : (
            <LoadingRows rows={2} />
          )}
        </div>
      </section>

      <section className="mt-14 rounded-3xl bg-navy-900 px-8 py-10 text-white">
        <h2 className="text-2xl font-semibold">Pensé pour la RDC</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((p) => (
            <div key={p.title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <p.icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">{p.title}</p>
                <p className="text-sm text-white/75">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 gap-8 rounded-3xl bg-teal-700 px-8 py-10 text-white lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-3xl font-semibold">Vous vendez, conduisez ou livrez ?</h2>
          <p className="mt-3 text-white/85">
            Restaurants, hôtels, boutiques, petits commerces, chauffeurs, coursiers et prestataires
            : rejoignez Kabi et recevez des clients dans votre ville.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/devenir-partenaire" kind="secondary" className="border-0">
              Devenir partenaire
            </Button>
            <Link
              href="/partenaire"
              className="inline-flex h-11 items-center rounded-xl border border-white/60 px-4 text-sm font-medium hover:bg-white/10"
            >
              Espace partenaire
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Soup, label: 'Restaurants et hôtels' },
            { icon: Store, label: 'Boutiques et commerces' },
            { icon: Car, label: 'Moto, taxi, tricycle, bus' },
            { icon: Wrench, label: 'Prestataires' },
          ].map((x) => (
            <div key={x.label} className={cx('rounded-2xl bg-white/10 p-4')}>
              <x.icon className="size-5" aria-hidden />
              <p className="mt-3 text-sm font-semibold">{x.label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
