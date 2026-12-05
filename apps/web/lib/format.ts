import { getCity, getDistrict, type Order } from '@/domain';

const TZ = 'Africa/Kinshasa';
const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, ...options });

const TIME = fmt({ hour: '2-digit', minute: '2-digit' });
const CLOCK = fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit' });
const DAY = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const SHORT = fmt({ day: 'numeric', month: 'short' });
const DATE = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' });
const FULL = fmt({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Heures affichées à l'heure de Kinshasa, comme dans l'application mobile. */
export const timeOf = (iso: string) => TIME.format(new Date(iso));
export const clockOf = (iso: string) => CLOCK.format(new Date(iso));
export const dayOf = (iso: string) => capital(DAY.format(new Date(iso)));
export const dateOf = (iso: string) => DATE.format(new Date(iso));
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

export const orderTitle = (o: Order) => {
  const first = o.partnerOrders[0];
  if (!first) return 'Envoi de colis';
  const more = o.partnerOrders.length - 1;
  return more > 0 ? `${first.partnerName} + ${more}` : first.partnerName;
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

/** Export CSV simple, ouvert dans un tableur. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
    .join('\n');
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
