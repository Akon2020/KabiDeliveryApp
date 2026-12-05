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
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import {
  getCity,
  getDistrict,
  type ActivityKind,
  type Order,
  type PartnerActivityType,
  type RideVehicleKind,
  type Sector,
  type z,
} from '@/domain';

const TZ = 'Africa/Kinshasa';
const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, ...options });

const TIME = fmt({ hour: '2-digit', minute: '2-digit' });
const CLOCK = fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit' });
const DAY = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const SHORT = fmt({ day: 'numeric', month: 'short' });
const FULL = fmt({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Heures affichées à l'heure de Kinshasa, quel que soit le réglage du téléphone. */
export const timeOf = (iso: string) => TIME.format(new Date(iso));
export const clockOf = (iso: string) => CLOCK.format(new Date(iso));
export const dayOf = (iso: string) => capital(DAY.format(new Date(iso)));
export const exactDate = (iso: string) => FULL.format(new Date(iso)).replace(',', '');

export function relativeDay(iso: string): string {
  const day = SHORT.format(new Date(iso));
  if (day === SHORT.format(new Date())) return "Aujourd'hui";
  if (day === SHORT.format(new Date(Date.now() - 86_400_000))) return 'Hier';
  return day;
}

export const placeOf = (x: { cityId?: string; districtId?: string }) =>
  [x.districtId && getDistrict(x.districtId)?.name, x.cityId && getCity(x.cityId)?.name]
    .filter(Boolean)
    .join(', ');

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
  account: Store,
};

export const orderTitle = (o: Order) => {
  const first = o.partnerOrders[0];
  if (!first) return 'Envoi de colis';
  const more = o.partnerOrders.length - 1;
  return more > 0 ? `${first.partnerName} + ${more}` : first.partnerName;
};

export const call = (phone?: string) => {
  if (phone) Linking.openURL(`tel:${phone}`).catch(() => {});
};

/** Formulaire simple : valeurs, erreurs par champ et validation zod. */
export function useForm<S extends z.ZodType, V extends Record<string, unknown>>(
  schema: S,
  initial: V,
) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof V>(key: K, value: V[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key as string]: '' }));
  };
  const submit = (onValid: (data: z.output<S>) => void, extra: Record<string, unknown> = {}) => {
    const parsed = schema.safeParse({ ...values, ...extra });
    if (parsed.success) {
      setErrors({});
      onValid(parsed.data);
      return;
    }
    const next: Record<string, string> = {};
    for (const issue of parsed.error.issues) next[issue.path.join('.')] ??= issue.message;
    setErrors(next);
  };
  const bind = (key: keyof V & string) => ({
    value: String(values[key] ?? ''),
    onChangeText: (text: string) => set(key, text as V[typeof key]),
    error: errors[key] || undefined,
  });
  return { values, errors, set, setErrors, submit, bind };
}

export const isWeb = Platform.OS === 'web';
