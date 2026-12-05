import type { Coordinates, Id } from './common';

export interface District {
  id: Id;
  cityId: Id;
  name: string;
}

export interface City {
  id: Id;
  name: string;
  province: string;
  center: Coordinates;
  isPilot: boolean;
  isActive: boolean;
}
