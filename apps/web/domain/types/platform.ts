import type { Id, IsoDateTime, Money } from './common';
import type { PartnerActivityType } from './partner';
import type { PaymentMethod } from './payment';

/** Numéro mobile money enregistré par un utilisateur. */
export interface Wallet {
  id: Id;
  userId: Id;
  method: Exclude<PaymentMethod, 'cash'>;
  phoneNumber: string;
  isDefault: boolean;
}

export type ActivityKind = 'order' | 'parcel' | 'ride' | 'payment' | 'account';

/** Ligne du journal d'activité, datée à la seconde. */
export interface ActivityEntry {
  id: Id;
  at: IsoDateTime;
  kind: ActivityKind;
  title: string;
  detail: string;
  amount?: Money;
  /** Opération liée, pour ouvrir le détail ou le reçu. */
  link?: { kind: 'order' | 'ride'; id: Id };
  hasReceipt: boolean;
}

/** Connexions et modifications de compte, conservées pour le journal d'activité. */
export interface AccountEvent {
  id: Id;
  userId: Id;
  at: IsoDateTime;
  title: string;
  detail: string;
}

export interface Campaign {
  id: Id;
  title: string;
  body: string;
  audience: 'clients' | 'partners' | 'all';
  cityId?: Id;
  status: 'draft' | 'sent';
  createdAt: IsoDateTime;
  sentAt?: IsoDateTime;
}

export type RefundStatus = 'requested' | 'approved' | 'declined';

export interface Refund {
  id: Id;
  reference: string;
  orderId?: Id;
  userId: Id;
  clientName: string;
  amount: Money;
  reason: string;
  status: RefundStatus;
  createdAt: IsoDateTime;
  decidedAt?: IsoDateTime;
}

export interface Payout {
  id: Id;
  reference: string;
  partnerId: Id;
  partnerName: string;
  periodLabel: string;
  grossSales: Money;
  status: 'pending' | 'paid';
  createdAt: IsoDateTime;
  paidAt?: IsoDateTime;
}

export interface PlatformSettings {
  inactiveCityIds: Id[];
  pausedActivities: PartnerActivityType[];
  maintenanceMessage: string;
  supportPhone: string;
  supportEmail: string;
}
