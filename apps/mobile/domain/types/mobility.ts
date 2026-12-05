import type { AddressSnapshot, Coordinates, Id, IsoDateTime, Money, StatusEvent } from './common';
import type { PaymentMethod, PaymentStatus } from './payment';

export type RideVehicleKind = 'car' | 'moto' | 'tricycle' | 'minibus';

export type RideStatus =
  | 'requested'
  | 'driver_assigned'
  | 'driver_arriving'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_driver';

export interface FareEstimate {
  vehicleKind: RideVehicleKind;
  distanceKm: number;
  durationMinutes: number;
  price: Money;
  /** Vrai tant que le tarif vient du mock et non du serveur. */
  isEstimate: true;
}

export interface Ride {
  id: Id;
  reference: string;
  clientId: Id;
  clientName: string;
  clientPhone: string;
  cityId: Id;
  vehicleKind: RideVehicleKind;
  pickup: AddressSnapshot;
  destination: AddressSnapshot;
  fare: Money;
  status: RideStatus;
  driverPartnerId?: Id;
  driverName?: string;
  driverPhone?: string;
  vehicleLabel?: string;
  driverPosition?: Coordinates;
  etaMinutes?: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  history: StatusEvent<RideStatus>[];
  createdAt: IsoDateTime;
}

export type BookingStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface Booking {
  id: Id;
  clientId: Id;
  clientName: string;
  partnerId: Id;
  partnerName: string;
  serviceOfferingId: Id;
  serviceName: string;
  startsAt: IsoDateTime;
  address?: AddressSnapshot;
  status: BookingStatus;
  notes?: string;
  history: StatusEvent<BookingStatus>[];
  createdAt: IsoDateTime;
}

export type QuoteStatus = 'requested' | 'answered' | 'accepted' | 'declined' | 'expired';

export interface QuoteRequest {
  id: Id;
  clientId: Id;
  clientName: string;
  partnerId: Id;
  partnerName: string;
  serviceOfferingId?: Id;
  description: string;
  status: QuoteStatus;
  answer?: { price: Money; message: string; validUntil: IsoDateTime };
  createdAt: IsoDateTime;
}
