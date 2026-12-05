import {
  Bike,
  Bus,
  Car,
  Carrot,
  Cpu,
  Hammer,
  HeartPulse,
  Package,
  ReceiptText,
  Shirt,
  ShoppingBag,
  Soup,
  Sparkles,
  Store,
  Truck,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ActivityKind, PartnerActivityType, RideVehicleKind, Sector } from '@/domain';

export const SECTOR_ICONS: Record<Sector, LucideIcon> = {
  food: Soup,
  groceries: Carrot,
  electronics: Cpu,
  fashion: Shirt,
  spare_parts: Hammer,
  health: HeartPulse,
  home: Store,
  beauty: Sparkles,
  services: Wrench,
  other: ShoppingBag,
};

export const VEHICLE_ICONS: Record<RideVehicleKind, LucideIcon> = {
  moto: Bike,
  car: Car,
  tricycle: Truck,
  minibus: Bus,
};

export const ACTIVITY_ICONS: Record<PartnerActivityType, LucideIcon> = {
  restaurant: Soup,
  hotel_restaurant: Store,
  shop: ShoppingBag,
  small_business: Carrot,
  pharmacy: HeartPulse,
  taxi: Car,
  moto: Bike,
  tricycle: Truck,
  bus_operator: Bus,
  courier: Package,
  service_provider: Wrench,
};

export const LOG_ICONS: Record<ActivityKind, LucideIcon> = {
  order: ShoppingBag,
  parcel: Package,
  ride: Car,
  payment: ReceiptText,
  account: UserRound,
};
