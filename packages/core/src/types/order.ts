import type { AddressSnapshot, Id, IsoDateTime, Money, StatusEvent } from './common';
import type { PaymentMethod, PaymentStatus } from './payment';

/** Statut global d'une commande, vu par le client. */
export type OrderStatus =
  | 'payment_pending'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'pickup_ready'
  | 'in_transit'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

/** Statut de la part d'une commande confiée à un partenaire (panier multi-vendeurs). */
export type PartnerOrderStatus =
  'pending' | 'accepted' | 'rejected' | 'preparing' | 'ready' | 'picked_up' | 'cancelled';

export type DeliveryStatus =
  'pending' | 'accepted' | 'picked_up' | 'in_transit' | 'delivered' | 'failed';

export type OrderKind = 'products' | 'parcel';

export interface OrderItem {
  id: Id;
  partnerId: Id;
  productId?: Id;
  variantId?: Id;
  name: string;
  unitPrice: Money;
  quantity: number;
  imageUrl?: string;
}

export interface PartnerOrder {
  id: Id;
  partnerId: Id;
  partnerName: string;
  itemIds: Id[];
  subtotal: Money;
  status: PartnerOrderStatus;
  pickupAddress: AddressSnapshot;
  /** Heure de retrait confirmée par le partenaire à l'acceptation. */
  readyAt?: IsoDateTime;
  rejectionReason?: string;
  history: StatusEvent<PartnerOrderStatus>[];
}

export interface DeliveryStop {
  /** Absent pour un colis : l'enlèvement se fait chez l'expéditeur. */
  partnerOrderId?: Id;
  address: AddressSnapshot;
  pickedUpAt?: IsoDateTime;
}

export interface Delivery {
  id: Id;
  orderId: Id;
  courierPartnerId?: Id;
  courierName?: string;
  courierPhone?: string;
  stops: DeliveryStop[];
  dropoff: AddressSnapshot;
  status: DeliveryStatus;
  fee: Money;
  proofPhotoUrl?: string;
  history: StatusEvent<DeliveryStatus>[];
}

export interface ParcelDetails {
  description: string;
  weightKg?: number;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  /** Lieu d'enlèvement du colis. */
  pickup: AddressSnapshot;
}

export interface Order {
  id: Id;
  reference: string;
  kind: OrderKind;
  clientId: Id;
  clientName: string;
  clientPhone: string;
  cityId: Id;
  items: OrderItem[];
  partnerOrders: PartnerOrder[];
  parcel?: ParcelDetails;
  subtotal: Money;
  deliveryFee: Money;
  total: Money;
  status: OrderStatus;
  deliveryAddress: AddressSnapshot;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  /** Code remis au livreur à la réception. Visible par le client uniquement. */
  deliveryPin?: string;
  delivery?: Delivery;
  history: StatusEvent<OrderStatus>[];
  channel: 'mobile' | 'web';
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}
