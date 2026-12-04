export type Id = string;

/** Date et heure au format ISO 8601, en UTC. */
export type IsoDateTime = string;

export type Currency = 'CDF';

/** Montant entier en francs congolais. */
export interface Money {
  amount: number;
  currency: Currency;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Copie figée d'une adresse au moment d'une commande ou d'une course. */
export interface AddressSnapshot {
  label?: string;
  line: string;
  details?: string;
  cityId: Id;
  districtId?: Id;
  coordinates?: Coordinates;
}

export interface Paginated<T> {
  count: number;
  next: number | null;
  previous: number | null;
  results: T[];
}

export interface PageParams {
  page?: number;
  pageSize?: number;
}

export interface StatusEvent<S extends string> {
  status: S;
  at: IsoDateTime;
  note?: string;
}
