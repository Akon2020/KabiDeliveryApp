import type { Id, IsoDateTime, Money } from './common';

export type PaymentMethod = 'mpesa' | 'airtel' | 'orange' | 'cash';

export type PaymentStatus =
  'pending' | 'processing' | 'success' | 'failed' | 'cancelled' | 'refunded';

export type PayableKind = 'order' | 'ride' | 'booking';

export interface Payment {
  id: Id;
  payable: { kind: PayableKind; id: Id };
  userId: Id;
  method: PaymentMethod;
  phoneNumber?: string;
  amount: Money;
  status: PaymentStatus;
  transactionRef?: string;
  failureReason?: string;
  createdAt: IsoDateTime;
  completedAt?: IsoDateTime;
}

export type LedgerEntryKind = 'payment' | 'commission' | 'payout' | 'refund' | 'adjustment';

export interface LedgerEntry {
  id: Id;
  kind: LedgerEntryKind;
  partnerId?: Id;
  userId?: Id;
  reference: string;
  amount: Money;
  direction: 'credit' | 'debit';
  description: string;
  createdAt: IsoDateTime;
}
