import type { Money } from './types';

export function money(amount: number): Money {
  return { amount: Math.round(amount), currency: 'CDF' };
}

export function addMoney(...values: Money[]): Money {
  return money(values.reduce((sum, v) => sum + v.amount, 0));
}

export function multiplyMoney(value: Money, factor: number): Money {
  return money(value.amount * factor);
}

/** 12500 -> "12 500 FC". Séparateur de milliers fixe pour un rendu identique sur mobile et web. */
export function formatMoney(value: Money | number): string {
  const amount = typeof value === 'number' ? value : value.amount;
  const sign = amount < 0 ? '-' : '';
  const digits = Math.abs(Math.round(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${digits} FC`;
}

/** Normalise un numéro RDC en +243XXXXXXXXX. Retourne null si le format est invalide. */
export function normalizeRdcPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '');
  let national: string;
  if (digits.startsWith('+243')) national = digits.slice(4);
  else if (digits.startsWith('00243')) national = digits.slice(5);
  else if (digits.startsWith('243') && digits.length === 12) national = digits.slice(3);
  else if (digits.startsWith('0')) national = digits.slice(1);
  else national = digits;
  if (!/^[89]\d{8}$/.test(national)) return null;
  return `+243${national}`;
}

/** +243810000001 -> "+243 81 000 0001". */
export function formatRdcPhone(phone: string): string {
  const normalized = normalizeRdcPhone(phone);
  if (!normalized) return phone;
  const n = normalized.slice(4);
  return `+243 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;
}

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
