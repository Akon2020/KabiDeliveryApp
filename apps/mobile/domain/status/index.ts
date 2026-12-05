import type { Tone } from '../brand/tokens';
import type {
  BookingStatus,
  ComplaintStatus,
  DeliveryStatus,
  KycDocumentStatus,
  OrderStatus,
  PartnerOrderStatus,
  PartnerStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  RefundStatus,
  RideStatus,
  RideVehicleKind,
} from '../types';

export interface StatusMeta {
  label: string;
  tone: Tone;
}

type StatusMap<S extends string> = Record<S, StatusMeta>;

export const ORDER_STATUS: StatusMap<OrderStatus> = {
  payment_pending: { label: 'Paiement en attente', tone: 'warning' },
  pending: { label: 'En attente du partenaire', tone: 'warning' },
  confirmed: { label: 'Confirmée', tone: 'info' },
  preparing: { label: 'En préparation', tone: 'info' },
  pickup_ready: { label: 'Prête à récupérer', tone: 'brand' },
  in_transit: { label: 'En livraison', tone: 'brand' },
  delivered: { label: 'Livrée', tone: 'success' },
  rejected: { label: 'Refusée', tone: 'danger' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
};

export const PARTNER_ORDER_STATUS: StatusMap<PartnerOrderStatus> = {
  pending: { label: 'Nouvelle demande', tone: 'warning' },
  accepted: { label: 'Acceptée', tone: 'info' },
  rejected: { label: 'Refusée', tone: 'danger' },
  preparing: { label: 'En préparation', tone: 'info' },
  ready: { label: 'Prête pour le coursier', tone: 'brand' },
  picked_up: { label: 'Remise au coursier', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
};

export const DELIVERY_STATUS: StatusMap<DeliveryStatus> = {
  pending: { label: "En attente d'un coursier", tone: 'warning' },
  accepted: { label: 'Coursier en route', tone: 'info' },
  picked_up: { label: 'Colis récupéré', tone: 'brand' },
  in_transit: { label: 'En livraison', tone: 'brand' },
  delivered: { label: 'Livrée', tone: 'success' },
  failed: { label: 'Échec de livraison', tone: 'danger' },
};

export const RIDE_STATUS: StatusMap<RideStatus> = {
  requested: { label: "Recherche d'un conducteur", tone: 'warning' },
  driver_assigned: { label: 'Conducteur trouvé', tone: 'info' },
  driver_arriving: { label: 'Conducteur en approche', tone: 'info' },
  in_progress: { label: 'Course en cours', tone: 'brand' },
  completed: { label: 'Course terminée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'neutral' },
  no_driver: { label: 'Aucun conducteur disponible', tone: 'danger' },
};

export const BOOKING_STATUS: StatusMap<BookingStatus> = {
  requested: { label: 'Demandé', tone: 'warning' },
  confirmed: { label: 'Confirmé', tone: 'info' },
  completed: { label: 'Terminé', tone: 'success' },
  cancelled: { label: 'Annulé', tone: 'neutral' },
  no_show: { label: 'Absence', tone: 'danger' },
};

export const PARTNER_STATUS: StatusMap<PartnerStatus> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  submitted: { label: 'Dossier envoyé', tone: 'info' },
  under_review: { label: 'En cours de vérification', tone: 'warning' },
  changes_requested: { label: 'Corrections demandées', tone: 'warning' },
  approved: { label: 'Actif', tone: 'success' },
  rejected: { label: 'Refusé', tone: 'danger' },
  suspended: { label: 'Suspendu', tone: 'danger' },
  terminated: { label: 'Partenariat terminé', tone: 'neutral' },
};

export const PRODUCT_STATUS: StatusMap<ProductStatus> = {
  available: { label: 'En ligne', tone: 'success' },
  withdrawn: { label: 'Retiré', tone: 'neutral' },
  out_of_stock: { label: 'Épuisé', tone: 'warning' },
};

export const PAYMENT_STATUS: StatusMap<PaymentStatus> = {
  pending: { label: 'En attente', tone: 'warning' },
  processing: { label: 'En cours', tone: 'info' },
  success: { label: 'Payé', tone: 'success' },
  failed: { label: 'Échoué', tone: 'danger' },
  cancelled: { label: 'Annulé', tone: 'neutral' },
  refunded: { label: 'Remboursé', tone: 'info' },
};

/** Transitions autorisées. Le serveur restera seul juge une fois l'API branchée. */
export const PARTNER_ORDER_TRANSITIONS: Record<PartnerOrderStatus, PartnerOrderStatus[]> = {
  pending: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['picked_up'],
  rejected: [],
  picked_up: [],
  cancelled: [],
};

export const DELIVERY_TRANSITIONS: Record<DeliveryStatus, DeliveryStatus[]> = {
  pending: ['accepted'],
  accepted: ['picked_up', 'pending'],
  picked_up: ['in_transit'],
  in_transit: ['delivered', 'failed'],
  delivered: [],
  failed: [],
};

export const RIDE_TRANSITIONS: Record<RideStatus, RideStatus[]> = {
  requested: ['driver_assigned', 'cancelled', 'no_driver'],
  driver_assigned: ['driver_arriving', 'cancelled'],
  driver_arriving: ['in_progress', 'cancelled'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
  no_driver: [],
};

export const PARTNER_TRANSITIONS: Record<PartnerStatus, PartnerStatus[]> = {
  draft: ['submitted'],
  submitted: ['under_review'],
  under_review: ['approved', 'changes_requested', 'rejected'],
  changes_requested: ['submitted'],
  approved: ['suspended', 'terminated'],
  suspended: ['approved', 'terminated'],
  rejected: [],
  terminated: [],
};

export function canTransition<S extends string>(table: Record<S, S[]>, from: S, to: S): boolean {
  return table[from].includes(to);
}

/** Le client peut annuler tant que la préparation n'a pas commencé. */
export const CLIENT_CANCELLABLE_ORDER_STATUSES: OrderStatus[] = [
  'payment_pending',
  'pending',
  'confirmed',
];

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  'payment_pending',
  'pending',
  'confirmed',
  'preparing',
  'pickup_ready',
  'in_transit',
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  mpesa: 'M-Pesa',
  airtel: 'Airtel Money',
  orange: 'Orange Money',
  cash: 'Espèces',
};

export const VEHICLE_KIND_LABELS: Record<RideVehicleKind, { label: string; capacity: string }> = {
  moto: { label: 'Moto', capacity: '1 passager' },
  car: { label: 'Taxi', capacity: '4 places' },
  tricycle: { label: 'Tricycle', capacity: '2 passagers et bagages' },
  minibus: { label: 'Minibus', capacity: 'Véhicule entier' },
};

export const COMPLAINT_STATUS: StatusMap<ComplaintStatus> = {
  open: { label: 'Ouverte', tone: 'warning' },
  in_progress: { label: 'En traitement', tone: 'info' },
  resolved: { label: 'Résolue', tone: 'success' },
  rejected: { label: 'Classée', tone: 'neutral' },
};

export const REFUND_STATUS: StatusMap<RefundStatus> = {
  requested: { label: 'À traiter', tone: 'warning' },
  approved: { label: 'Remboursé', tone: 'success' },
  declined: { label: 'Refusé', tone: 'danger' },
};

export const KYC_DOCUMENT_STATUS: StatusMap<KycDocumentStatus> = {
  pending: { label: 'À vérifier', tone: 'warning' },
  accepted: { label: 'Validé', tone: 'success' },
  rejected: { label: 'À remplacer', tone: 'danger' },
  expired: { label: 'Expiré', tone: 'danger' },
};
