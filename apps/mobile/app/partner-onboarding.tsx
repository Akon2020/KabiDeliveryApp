import { Camera, Check, CircleAlert, FileText, Phone, Store, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Chips,
  Field,
  Hero,
  IconTile,
  KeyValue,
  List,
  Row,
  Screen,
  Section,
  Steps,
  styles,
  T,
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
  type z,
} from '@/domain';
import { back, go, openSpace, useAction, useData, useUser } from '@/lib/app';
import { takePhoto } from '@/lib/device';
import { ACTIVITY_ICONS, useForm } from '@/lib/helpers';

const TYPES = Object.keys(ACTIVITIES) as PartnerActivityType[];
const VEHICLES: Partial<Record<PartnerActivityType, Vehicle['kind']>> = {
  taxi: 'car',
  moto: 'moto',
  tricycle: 'tricycle',
  bus_operator: 'minibus',
};
const FINANCE = [
  'Commission',
  'Base de calcul',
  'Frais',
  "Mode d'encaissement",
  'Calendrier de versement',
  "Règles d'annulation et de remboursement",
];
const TITLES = ['Votre activité', 'Votre identité', 'Vos justificatifs', 'Vérification et accord'];

type Files = Partial<Record<KycDocumentType, { name: string; uri: string }>>;

export default function PartnerOnboardingScreen() {
  const user = useUser();
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState<PartnerActivityType>('restaurant');
  const [files, setFiles] = useState<Files>({});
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
  const apply = useAction(
    (s) => {
      const id = partnerIdentitySchema.parse(identity.values);
      // Un véhicule sans tiers n'a pas d'autorisation de propriétaire à fournir.
      const own = thirdParty ? [] : ['owner_authorization' as const];
      return s.partnerSpace.apply({
        activity,
        displayName: id.displayName,
        contactName: `${id.contactFirstName} ${id.contactLastName}`,
        phone: id.contactPhone,
        cityId: id.cityId,
        districtId: id.districtId || undefined,
        address: id.address,
        documents: [
          ...documents.map((type) => ({
            type,
            fileName: files[type]?.name ?? '',
            previewUrl: files[type]?.uri,
          })),
          ...own
            .filter((type) => meta.requiredDocuments.includes(type))
            .map((type) => ({ type, fileName: 'Sans objet, véhicule personnel' })),
        ],
        vehicle: vehicleKind ? vehicleSchema.parse(vehicleInput()) : undefined,
        termsVersionIds: terms.data?.map((t) => t.id) ?? [],
        channel: 'mobile',
      });
    },
    { onSuccess: () => setStep(4) },
  );

  const vehicleInput = () => ({
    ...vehicle.values,
    kind: vehicleKind,
    ownedByThirdParty: thirdParty,
    year: Number(vehicle.values.year) || undefined,
    seats: Number(vehicle.values.seats) || undefined,
  });

  const next = () => {
    if (step !== 1) {
      setStep(step + 1);
      return;
    }
    identity.submit((_: z.output<typeof partnerIdentitySchema>) => {
      if (vehicleKind) vehicle.submit(() => setStep(2), vehicleInput());
      else setStep(2);
    });
  };

  const photograph = async (type: KycDocumentType) => {
    const photo = await takePhoto();
    if (photo) setFiles((f) => ({ ...f, [type]: photo }));
  };

  if (user.partnerId && step < 4) {
    return (
      <Screen title="Devenir partenaire">
        <Hero
          icon={Store}
          title="Vous avez déjà un dossier"
          text="Suivez son avancement depuis votre espace partenaire."
          action="Voir mon dossier"
          onAction={() => go('/partner-file')}
        />
      </Screen>
    );
  }
  if (step === 4) {
    return (
      <Screen
        noBack
        footer={
          <>
            <Button title="Suivre mon dossier" onPress={() => openSpace('/partner-file')} />
            <Button
              title="Retour à l'accueil"
              kind="secondary"
              onPress={() => openSpace('/home')}
            />
          </>
        }
      >
        <Hero
          icon={Check}
          size={150}
          title="Demande envoyée"
          text={TERMS_ACCEPTANCE.afterSending}
        />
      </Screen>
    );
  }
  return (
    <Screen
      title="Devenir partenaire"
      noBack={step > 0}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {step > 0 ? (
            <Button
              style={{ flex: 1 }}
              title="Retour"
              kind="secondary"
              onPress={() => setStep(step - 1)}
            />
          ) : (
            <Button
              style={{ flex: 1 }}
              title="Plus tard"
              kind="ghost"
              onPress={() => back('/home')}
            />
          )}
          <Button
            style={{ flex: 2 }}
            title={step === 3 ? TERMS_ACCEPTANCE.button : 'Continuer'}
            disabled={
              (step === 2 && missing.length > 0) || (step === 3 && (!accepted || !terms.data))
            }
            loading={apply.isPending}
            onPress={() => (step === 3 ? apply.mutate(undefined) : next())}
          />
        </View>
      }
    >
      <Steps current={step + 1} total={4} label={TITLES[step] ?? ''} />
      {step === 0 ? (
        <View style={[styles.wrap, { gap: 10 }]}>
          {TYPES.map((type) => (
            <Card
              key={type}
              selected={type === activity}
              onPress={() => setActivity(type)}
              label={ACTIVITIES[type].label}
              style={{ width: '47%', flexGrow: 1, gap: 10, padding: 14 }}
            >
              <IconTile
                icon={ACTIVITY_ICONS[type]}
                tone={type === activity ? 'navy' : 'brand'}
                round={false}
              />
              <T v="medium">{ACTIVITIES[type].label}</T>
              {ACTIVITIES[type].ordersComingSoon ? (
                <Badge label="Commandes bientôt" tone="warning" />
              ) : null}
            </Card>
          ))}
        </View>
      ) : null}
      {step === 1 ? (
        <>
          <Field
            label={meta.family === 'commerce' ? 'Nom du commerce' : "Nom de l'activité"}
            icon={Store}
            {...identity.bind('displayName')}
          />
          <Field label="Prénom" icon={User} {...identity.bind('contactFirstName')} />
          <Field label="Nom" icon={User} {...identity.bind('contactLastName')} />
          <Field
            label="Téléphone"
            icon={Phone}
            keyboardType="phone-pad"
            {...identity.bind('contactPhone')}
          />
          <T v="small">Ville</T>
          <Chips
            scroll
            value={identity.values.cityId}
            onChange={(v) => {
              identity.set('cityId', v);
              identity.set('districtId', '');
            }}
            options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Chips
            outline
            value={identity.values.districtId}
            onChange={(v) => identity.set('districtId', v)}
            options={getDistrictsOfCity(identity.values.cityId).map((d) => ({
              value: d.id,
              label: d.name,
            }))}
          />
          <Field label="Adresse ou point de collecte" {...identity.bind('address')} />
          {vehicleKind ? (
            <Section title="Véhicule">
              <Field label="Marque" {...vehicle.bind('make')} />
              <Field label="Modèle" {...vehicle.bind('model')} />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Field
                  label="Année"
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                  {...vehicle.bind('year')}
                />
                <Field
                  label="Places autorisées"
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                  {...vehicle.bind('seats')}
                />
              </View>
              <Field label="Couleur" {...vehicle.bind('color')} />
              <Field label="Plaque" autoCapitalize="characters" {...vehicle.bind('plate')} />
              <Field
                label="Numéro de châssis"
                autoCapitalize="characters"
                {...vehicle.bind('chassisNumber')}
              />
              <List>
                <Row
                  title="Le véhicule appartient à un tiers"
                  right={
                    <Toggle
                      label="Le véhicule appartient à un tiers"
                      value={thirdParty}
                      onChange={setThirdParty}
                    />
                  }
                />
              </List>
            </Section>
          ) : null}
        </>
      ) : null}
      {step === 2
        ? documents.map((type) => {
            const file = files[type];
            return (
              <Card key={type} style={[styles.row, { gap: 12 }]}>
                <IconTile icon={file ? Check : FileText} tone={file ? 'success' : 'navy'} />
                <View style={{ flex: 1 }}>
                  <T v="medium">{KYC_DOCUMENT_LABELS[type]}</T>
                  <T v="small" color="secondary">
                    {file ? 'Photo ajoutée' : 'À photographier'}
                  </T>
                </View>
                <Button
                  small
                  kind="secondary"
                  icon={Camera}
                  title={file ? 'Refaire' : 'Photo'}
                  onPress={() => void photograph(type)}
                />
              </Card>
            );
          })
        : null}
      {step === 3 ? (
        <>
          <Card>
            <KeyValue label="Activité" value={meta.label} />
            <KeyValue label="Nom" value={identity.values.displayName} />
            <KeyValue label="Justificatifs" value={`${documents.length} ajouté(s)`} />
          </Card>
          <Section title="Récapitulatif financier">
            <Card>
              {FINANCE.map((f) => (
                <KeyValue key={f} label={f} value="À compléter" />
              ))}
            </Card>
          </Section>
          <T v="small" color="secondary">
            {TERMS_ACCEPTANCE.beforeSending}
          </T>
          <List>
            <Row
              icon={FileText}
              title="Lire les conditions"
              subtitle={`Conditions communes et ${meta.label.toLowerCase()}`}
              onPress={() => go(`/terms?activity=${activity}`)}
            />
            {meta.termsSection ? null : (
              <Row
                icon={CircleAlert}
                tone="warning"
                title="Conditions du service"
                subtitle="À compléter pour cette activité"
              />
            )}
          </List>
          <Card>
            <Checkbox checked={accepted} onChange={setAccepted}>
              {acceptanceTextFor(meta.label)}
            </Checkbox>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
