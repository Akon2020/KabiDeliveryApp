import type { Coordinates, Id, IsoDateTime, StatusEvent } from './common';

/**
 * Types d'activité d'un Business Partner.
 * Motos et tricycles suivent les conditions des chauffeurs de taxi (décision du 2026-12-04).
 */
export type PartnerActivityType =
  | 'shop'
  | 'small_business'
  | 'restaurant'
  | 'hotel_restaurant'
  | 'pharmacy'
  | 'taxi'
  | 'moto'
  | 'tricycle'
  | 'bus_operator'
  | 'courier'
  | 'service_provider';

export type PartnerFamily = 'commerce' | 'transport' | 'delivery' | 'services';

/** Les coursiers peuvent être indépendants ou agents de Kabi (décision du 2026-12-04). */
export type CourierEmployment = 'independent' | 'agent';

export type PartnerStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'terminated';

export type KycDocumentType =
  | 'identity_document'
  | 'selfie'
  | 'driving_license'
  | 'vehicle_registration'
  | 'technical_inspection'
  | 'operating_permit'
  | 'insurance'
  | 'owner_authorization'
  | 'pharmacy_authorization'
  | 'pharmacist_credentials'
  | 'business_registration'
  | 'other';

export type KycDocumentStatus = 'pending' | 'accepted' | 'rejected' | 'expired';

export interface KycDocument {
  id: Id;
  partnerId: Id;
  type: KycDocumentType;
  fileName: string;
  /** URL d'une image d'exemple en mode mock. Jamais un document réel. */
  previewUrl?: string;
  status: KycDocumentStatus;
  expiresAt?: IsoDateTime;
  rejectionReason?: string;
  uploadedAt: IsoDateTime;
}

export interface PartnerActivity {
  type: PartnerActivityType;
  status: PartnerStatus;
  /** Version des conditions acceptées pour cette activité. */
  acceptedTermsVersionId?: Id;
  courierEmployment?: CourierEmployment;
  /** Pharmacies : catégories approuvées pour la vente via Kabi. */
  approvedCategories?: string[];
}

export interface Vehicle {
  id: Id;
  partnerId: Id;
  kind: 'car' | 'moto' | 'tricycle' | 'minibus' | 'bus';
  make: string;
  model: string;
  year: number;
  color: string;
  plate: string;
  chassisNumber: string;
  seats: number;
  status: 'pending' | 'approved' | 'rejected';
  ownedByThirdParty: boolean;
}

export interface OpeningSlot {
  /** 0 = dimanche, 6 = samedi. */
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  opensAt: string;
  closesAt: string;
}

export interface Partner {
  id: Id;
  userId: Id;
  displayName: string;
  legalName?: string;
  activities: PartnerActivity[];
  status: PartnerStatus;
  cityId: Id;
  districtId?: Id;
  address?: string;
  coordinates?: Coordinates;
  contactName: string;
  contactPhone: string;
  openingHours: OpeningSlot[];
  /** Statut "Disponible" (transport, livraison) ou ouverture aux demandes (commerces). */
  isAvailable: boolean;
  /** Mise en pause des nouvelles demandes (cuisine saturée par exemple). */
  isPaused: boolean;
  ratingAverage?: number;
  ratingCount: number;
  storefrontSlug?: string;
  statusHistory: StatusEvent<PartnerStatus>[];
  createdAt: IsoDateTime;
}
