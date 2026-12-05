'use client';

import { Check, FileCheck2, Store, Wallet } from 'lucide-react';
import { Badge, Button, Card, IconTile, PageHeader } from '@/components/ui';
import { ACTIVITIES, type PartnerActivityType } from '@/domain';
import { ACTIVITY_ICONS } from '@/lib/icons';

const STEPS = [
  {
    icon: Store,
    title: 'Choisissez votre activité',
    text: 'Commerce, restaurant, transport, livraison ou prestation de services.',
  },
  {
    icon: FileCheck2,
    title: 'Envoyez vos justificatifs',
    text: "Pièce d'identité et documents propres à votre activité.",
  },
  {
    icon: Check,
    title: 'Acceptez les conditions',
    text: 'Conditions communes, conditions de votre service et récapitulatif financier.',
  },
  {
    icon: Wallet,
    title: 'Recevez vos premiers clients',
    text: 'Après vérification par Kabi, votre compte est activé.',
  },
];

export default function BecomePartnerPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <PageHeader
        title="Devenir partenaire"
        subtitle="Rejoignez Kabi Delivery et recevez des demandes de clients dans votre ville."
        actions={<Button href="/devenir-partenaire/inscription">Commencer mon inscription</Button>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {STEPS.map((s, i) => (
          <Card key={s.title}>
            <IconTile icon={s.icon} tone={i % 2 ? 'brand' : 'navy'} />
            <p className="mt-3 font-semibold">
              {i + 1}. {s.title}
            </p>
            <p className="mt-1 text-sm text-text-secondary">{s.text}</p>
          </Card>
        ))}
      </div>
      <h2 className="mb-4 mt-10 text-xl font-semibold">Activités acceptées</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(ACTIVITIES) as PartnerActivityType[]).map((type) => {
          const Icon = ACTIVITY_ICONS[type];
          const meta = ACTIVITIES[type];
          return (
            <div
              key={type}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4"
            >
              <IconTile icon={Icon} tone="brand" size="sm" />
              <div className="min-w-0">
                <p className="font-medium">{meta.label}</p>
                {meta.ordersComingSoon ? (
                  <Badge tone="warning">Commandes bientôt disponibles</Badge>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <Card className="mt-10" title="Avant de commencer">
        <p className="text-sm text-text-secondary">
          Lisez les{' '}
          <a href="/conditions" className="text-link underline">
            conditions de partenariat
          </a>
          . Vous les accepterez à la fin de l&apos;inscription, avec le récapitulatif financier de
          votre activité. Les coursiers peuvent être indépendants ou agents de Kabi.
        </p>
      </Card>
    </div>
  );
}
