import type { KycDocumentType, PartnerActivityType, PartnerFamily, Sector } from './types';

export interface ActivityMeta {
  label: string;
  family: PartnerFamily;
  /** Section des Conditions de partenariat qui s'applique, ou null si aucune section n'existe. */
  termsSection: string | null;
  requiredDocuments: KycDocumentType[];
  defaultSector?: Sector;
  /** Vrai si l'activité ne peut pas encore recevoir de commandes (décision Q6). */
  ordersComingSoon?: boolean;
}

/**
 * Métadonnées par type d'activité.
 * Les justificatifs suivent les Conditions de partenariat (sections 2.1 à 2.7).
 * Pour coursiers et prestataires, les Conditions ne contiennent pas encore de section dédiée.
 */
export const ACTIVITIES: Record<PartnerActivityType, ActivityMeta> = {
  shop: {
    label: 'Boutique ou magasin',
    family: 'commerce',
    termsSection: '2.1',
    requiredDocuments: ['identity_document', 'business_registration'],
    defaultSector: 'fashion',
  },
  small_business: {
    label: 'Petit commerce sans boutique',
    family: 'commerce',
    termsSection: '2.2',
    requiredDocuments: ['identity_document'],
    defaultSector: 'food',
  },
  restaurant: {
    label: 'Restaurant ou traiteur',
    family: 'commerce',
    termsSection: '2.3',
    requiredDocuments: ['identity_document', 'business_registration'],
    defaultSector: 'food',
  },
  hotel_restaurant: {
    label: "Restaurant d'hôtel",
    family: 'commerce',
    termsSection: '2.4',
    requiredDocuments: ['identity_document', 'business_registration'],
    defaultSector: 'food',
  },
  pharmacy: {
    label: 'Pharmacie',
    family: 'commerce',
    termsSection: '2.5',
    requiredDocuments: ['identity_document', 'pharmacy_authorization', 'pharmacist_credentials'],
    defaultSector: 'health',
    ordersComingSoon: true,
  },
  taxi: {
    label: 'Chauffeur de taxi',
    family: 'transport',
    termsSection: '2.6',
    requiredDocuments: [
      'identity_document',
      'driving_license',
      'vehicle_registration',
      'technical_inspection',
      'operating_permit',
      'insurance',
    ],
  },
  moto: {
    label: 'Conducteur de moto',
    family: 'transport',
    termsSection: '2.6',
    requiredDocuments: [
      'identity_document',
      'driving_license',
      'vehicle_registration',
      'technical_inspection',
      'operating_permit',
      'insurance',
    ],
  },
  tricycle: {
    label: 'Conducteur de tricycle',
    family: 'transport',
    termsSection: '2.6',
    requiredDocuments: [
      'identity_document',
      'driving_license',
      'vehicle_registration',
      'technical_inspection',
      'operating_permit',
      'insurance',
    ],
  },
  bus_operator: {
    label: 'Exploitant de bus ou minibus',
    family: 'transport',
    termsSection: '2.7',
    requiredDocuments: [
      'identity_document',
      'business_registration',
      'operating_permit',
      'insurance',
    ],
  },
  courier: {
    label: 'Coursier',
    family: 'delivery',
    termsSection: null,
    requiredDocuments: ['identity_document'],
  },
  service_provider: {
    label: 'Prestataire de services',
    family: 'services',
    termsSection: null,
    requiredDocuments: ['identity_document'],
    defaultSector: 'services',
  },
};

export const KYC_DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  identity_document: "Pièce d'identité officielle",
  selfie: 'Photo de vérification',
  driving_license: 'Permis de conduire',
  vehicle_registration: "Justificatif d'immatriculation",
  technical_inspection: 'Contrôle technique',
  operating_permit: "Titre d'exploitation",
  insurance: 'Assurance',
  owner_authorization: 'Autorisation du propriétaire du véhicule',
  pharmacy_authorization: "Autorisation de l'officine",
  pharmacist_credentials: 'Justificatifs du pharmacien responsable',
  business_registration: "Justificatif d'activité",
  other: 'Autre document',
};

export const SECTOR_LABELS: Record<Sector, string> = {
  food: 'Restauration',
  groceries: 'Alimentation',
  electronics: 'Électronique',
  fashion: 'Habillement',
  spare_parts: 'Pièces de rechange',
  health: 'Santé',
  home: 'Maison',
  beauty: 'Beauté',
  services: 'Services',
  other: 'Autres',
};
