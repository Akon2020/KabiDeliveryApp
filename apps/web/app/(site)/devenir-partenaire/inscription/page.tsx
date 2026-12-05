'use client';

import { Check, CircleAlert, FileText, Upload } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Guard } from '@/components/layout/Guard';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  cx,
  EmptyState,
  Field,
  IconTile,
  KeyValue,
  Notice,
  PageHeader,
  Select,
  Toggle,
} from '@/components/ui';
import {
  acceptanceTextFor,
  ACTIVITIES,
  CITIES,
  getDistrictsOfCity,
  KYC_DOCUMENT_LABELS,
  partnerIdentitySchema,
  TERMS_ACCEPTANCE,
  vehicleSchema,
  type KycDocumentType,
  type PartnerActivityType,
  type Vehicle,
} from '@/domain';
import { useForm } from '@/lib/form';
import { ACTIVITY_ICONS } from '@/lib/icons';
import { useAction, useApp, useData, useUser } from '@/lib/providers';

const TYPES = Object.keys(ACTIVITIES) as PartnerActivityType[];
const VEHICLES: Partial<Record<PartnerActivityType, Vehicle['kind']>> = {
  taxi: 'car',
  moto: 'moto',
  tricycle: 'tricycle',
  bus_operator: 'minibus',
};
/** Récapitulatif financier (Conditions, prix et règlements) : aucune valeur fournie à ce jour. */
const FINANCE = [
  'Commission',
  'Base de calcul',
  'Frais',
  "Mode d'encaissement",
  'Calendrier de versement',
  "Règles d'annulation et de remboursement",
];
const TITLES = ['Votre activité', 'Votre identité', 'Vos justificatifs', 'Vérification et accord'];

function Onboarding() {
  const user = useUser();
  const { refreshSession } = useApp();
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState<PartnerActivityType>('restaurant');
  const [files, setFiles] = useState<Partial<Record<KycDocumentType, string>>>({});
  const [accepted, setAccepted] = useState(false);
  const [thirdParty, setThirdParty] = useState(false);
  const meta = ACTIVITIES[activity];
  const vehicleKind = VEHICLES[activity];
  const identity = useForm(partnerIdentitySchema, {
    displayName: '',
    contactFirstName: user.firstName,
    contactLastName: user.lastName,
    contactPhone: user.phone ?? '',
    cityId: user.cityId ?? 'kinshasa',
    districtId: '',
    address: '',
  });
  const vehicle = useForm(vehicleSchema, {
    make: '',
    model: '',
    year: '',
    color: '',
    plate: '',
    chassisNumber: '',
    seats: '',
  });
  const terms = useData(['terms', activity], (s) => s.partnerSpace.listTerms(activity));
  const documents = meta.requiredDocuments.filter((d) => d !== 'owner_authorization' || thirdParty);
  const missing = documents.filter((d) => !files[d]);
  const vehicleInput = () => ({
    ...vehicle.values,
    kind: vehicleKind,
    ownedByThirdParty: thirdParty,
    year: Number(vehicle.values.year) || undefined,
    seats: Number(vehicle.values.seats) || undefined,
  });
  const apply = useAction(
    (s) => {
      const id = partnerIdentitySchema.parse(identity.values);
      const own = thirdParty ? [] : (['owner_authorization'] as const);
      return s.partnerSpace.apply({
        activity,
        displayName: id.displayName,
        contactName: `${id.contactFirstName} ${id.contactLastName}`,
        phone: id.contactPhone,
        cityId: id.cityId,
        districtId: id.districtId || undefined,
        address: id.address,
        documents: [
          ...documents.map((type) => ({ type, fileName: files[type] ?? '' })),
          ...own
            .filter((type) => meta.requiredDocuments.includes(type))
            .map((type) => ({ type, fileName: 'Sans objet, véhicule personnel' })),
        ],
        vehicle: vehicleKind ? vehicleSchema.parse(vehicleInput()) : undefined,
        termsVersionIds: terms.data?.map((t) => t.id) ?? [],
        channel: 'web',
      });
    },
    {
      onSuccess: async () => {
        await refreshSession();
        setStep(4);
      },
    },
  );
  const next = () => {
    if (step !== 1) return setStep(step + 1);
    identity.submit(() => {
      if (vehicleKind) vehicle.submit(() => setStep(2), vehicleInput());
      else setStep(2);
    });
  };

  if (step === 4) {
    return (
      <Card>
        <EmptyState
          icon={Check}
          title="Demande envoyée"
          text={TERMS_ACCEPTANCE.afterSending}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button href="/partenaire/dossier">Suivre mon dossier</Button>
              <Button href="/" kind="secondary">
                Retour à l&apos;accueil
              </Button>
            </div>
          }
        />
      </Card>
    );
  }
  if (user.partnerId) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="Vous avez déjà un dossier"
          text="Suivez son avancement depuis votre espace partenaire."
          action={<Button href="/partenaire/dossier">Voir mon dossier</Button>}
        />
      </Card>
    );
  }

  return (
    <>
      <ol
        className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4"
        aria-label="Étapes de l'inscription"
      >
        {TITLES.map((t, i) => (
          <li
            key={t}
            aria-current={i === step ? 'step' : undefined}
            className={cx(
              'rounded-xl border px-3 py-2 text-sm',
              i === step
                ? 'border-navy bg-navy text-white'
                : i < step
                  ? 'border-teal text-link'
                  : 'border-border text-text-secondary',
            )}
          >
            <span className="font-semibold">{i + 1}.</span> {t}
          </li>
        ))}
      </ol>
      <Card>
        {step === 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TYPES.map((type) => {
              const Icon = ACTIVITY_ICONS[type];
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={type === activity}
                  onClick={() => setActivity(type)}
                  className={cx(
                    'flex items-center gap-3 rounded-xl border p-4 text-left',
                    type === activity
                      ? 'border-navy ring-2 ring-navy/20'
                      : 'border-border hover:bg-surface-muted',
                  )}
                >
                  <IconTile icon={Icon} tone={type === activity ? 'navy' : 'brand'} size="sm" />
                  <span className="min-w-0">
                    <span className="block font-medium">{ACTIVITIES[type].label}</span>
                    {ACTIVITIES[type].ordersComingSoon ? (
                      <Badge tone="warning">Commandes bientôt</Badge>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
        {step === 1 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field
              className="md:col-span-2"
              label={meta.family === 'commerce' ? 'Nom du commerce' : "Nom de l'activité"}
              {...identity.bind('displayName')}
            />
            <Field label="Prénom du responsable" {...identity.bind('contactFirstName')} />
            <Field label="Nom du responsable" {...identity.bind('contactLastName')} />
            <Field label="Téléphone" type="tel" {...identity.bind('contactPhone')} />
            <Select
              label="Ville"
              value={identity.values.cityId}
              onChange={(v) => {
                identity.set('cityId', v);
                identity.set('districtId', '');
              }}
              options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Select
              label="Quartier"
              value={identity.values.districtId}
              placeholder="Choisir"
              onChange={(v) => identity.set('districtId', v)}
              options={getDistrictsOfCity(identity.values.cityId).map((d) => ({
                value: d.id,
                label: d.name,
              }))}
            />
            <Field label="Adresse ou point de collecte" {...identity.bind('address')} />
            {vehicleKind ? (
              <fieldset className="grid grid-cols-1 gap-4 rounded-xl border border-border p-4 md:col-span-2 md:grid-cols-3">
                <legend className="px-1 text-sm font-semibold">Véhicule</legend>
                <Field label="Marque" {...vehicle.bind('make')} />
                <Field label="Modèle" {...vehicle.bind('model')} />
                <Field label="Année" inputMode="numeric" {...vehicle.bind('year')} />
                <Field label="Couleur" {...vehicle.bind('color')} />
                <Field label="Plaque" {...vehicle.bind('plate')} />
                <Field label="Places autorisées" inputMode="numeric" {...vehicle.bind('seats')} />
                <Field
                  className="md:col-span-2"
                  label="Numéro de châssis"
                  {...vehicle.bind('chassisNumber')}
                />
                <div className="md:col-span-3">
                  <Toggle
                    label="Le véhicule appartient à un tiers"
                    description="Une autorisation du propriétaire sera demandée."
                    checked={thirdParty}
                    onChange={setThirdParty}
                  />
                </div>
              </fieldset>
            ) : null}
          </div>
        ) : null}
        {step === 2 ? (
          <div className="flex flex-col gap-3">
            <Notice>
              Démonstration : choisissez une image d&apos;exemple, jamais un document réel. Seul le
              nom du fichier est conservé.
            </Notice>
            {documents.map((type) => (
              <div
                key={type}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-4"
              >
                <IconTile
                  icon={files[type] ? Check : FileText}
                  tone={files[type] ? 'success' : 'navy'}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{KYC_DOCUMENT_LABELS[type]}</p>
                  <p className="truncate text-sm text-text-secondary">
                    {files[type] ?? 'Fichier à ajouter'}
                  </p>
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-medium hover:bg-surface-muted">
                  <Upload className="size-4" aria-hidden />
                  {files[type] ? 'Remplacer' : 'Choisir un fichier'}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setFiles((f) => ({ ...f, [type]: file.name }));
                    }}
                  />
                </label>
              </div>
            ))}
          </div>
        ) : null}
        {step === 3 ? (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="mb-2 font-semibold">Votre dossier</h2>
              <KeyValue label="Activité" value={meta.label} />
              <KeyValue label="Nom" value={identity.values.displayName} />
              <KeyValue
                label="Ville"
                value={CITIES.find((c) => c.id === identity.values.cityId)?.name}
              />
              <KeyValue label="Justificatifs" value={`${documents.length} ajouté(s)`} />
              <button
                type="button"
                className="mt-1 text-sm text-link underline"
                onClick={() => setStep(1)}
              >
                Corriger mes informations
              </button>
            </div>
            <div>
              <h2 className="mb-2 font-semibold">Récapitulatif financier</h2>
              <div className="rounded-xl border border-border px-4 py-2">
                {FINANCE.map((f) => (
                  <KeyValue key={f} label={f} value={<Badge tone="warning">À compléter</Badge>} />
                ))}
              </div>
            </div>
            <p className="text-sm text-text-secondary">{TERMS_ACCEPTANCE.beforeSending}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/conditions${meta.termsSection ? `?section=${meta.termsSection}#section-${meta.termsSection}` : ''}`}
                target="_blank"
                className="inline-flex items-center gap-2 text-sm font-medium text-link underline"
              >
                <FileText className="size-4" aria-hidden />
                Lire les conditions communes et celles du service
              </Link>
            </div>
            {meta.termsSection ? null : (
              <Notice tone="warning" icon={CircleAlert}>
                Conditions du service {meta.label.toLowerCase()} : À compléter. Les conditions
                communes s&apos;appliquent.
              </Notice>
            )}
            <div className="rounded-xl border border-border p-4">
              <Checkbox checked={accepted} onChange={setAccepted}>
                {acceptanceTextFor(meta.label)}
              </Checkbox>
            </div>
          </div>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-border pt-4">
          {step > 0 ? (
            <Button kind="secondary" onClick={() => setStep(step - 1)}>
              Retour
            </Button>
          ) : (
            <Button kind="ghost" href="/devenir-partenaire">
              Plus tard
            </Button>
          )}
          <Button
            disabled={
              (step === 2 && missing.length > 0) || (step === 3 && (!accepted || !terms.data))
            }
            loading={apply.isPending}
            onClick={() => (step === 3 ? apply.mutate(undefined) : next())}
          >
            {step === 3 ? TERMS_ACCEPTANCE.button : 'Continuer'}
          </Button>
        </div>
      </Card>
    </>
  );
}

export default function PartnerOnboardingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <PageHeader
        title="Inscription partenaire"
        crumbs={[
          { label: 'Devenir partenaire', href: '/devenir-partenaire' },
          { label: 'Inscription' },
        ]}
      />
      <Guard allow={(u) => u.role !== 'admin'}>
        <Onboarding />
      </Guard>
    </div>
  );
}
