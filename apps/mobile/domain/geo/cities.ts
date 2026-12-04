import type { City, District } from '../types';

/** Villes pilotes (Note 2.3, Roadmap TASK-601). */
export const CITIES: City[] = [
  {
    id: 'kinshasa',
    name: 'Kinshasa',
    province: 'Kinshasa',
    center: { latitude: -4.3217, longitude: 15.3125 },
    isPilot: true,
    isActive: true,
  },
  {
    id: 'goma',
    name: 'Goma',
    province: 'Nord-Kivu',
    center: { latitude: -1.6792, longitude: 29.2228 },
    isPilot: true,
    isActive: true,
  },
  {
    id: 'bukavu',
    name: 'Bukavu',
    province: 'Sud-Kivu',
    center: { latitude: -2.5083, longitude: 28.8608 },
    isPilot: true,
    isActive: true,
  },
  {
    id: 'bunia',
    name: 'Bunia',
    province: 'Ituri',
    center: { latitude: 1.5594, longitude: 30.2522 },
    isPilot: true,
    isActive: true,
  },
];

const district = (cityId: string, name: string): District => ({
  id: `${cityId}-${name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}`,
  cityId,
  name,
});

/** Liste indicative de communes et quartiers, à valider par l'équipe opérationnelle. */
export const DISTRICTS: District[] = [
  ...[
    'Gombe',
    'Lingwala',
    'Kinshasa',
    'Barumbu',
    'Kasa-Vubu',
    'Kalamu',
    'Bandalungwa',
    'Ngaliema',
    'Limete',
    'Masina',
  ].map((n) => district('kinshasa', n)),
  ...['Himbi', 'Katindo', 'Mabanga', 'Kyeshero', 'Les Volcans', 'Majengo', 'Ndosho'].map((n) =>
    district('goma', n),
  ),
  ...['Ibanda', 'Kadutu', 'Bagira', 'Nyalukemba', 'Ndendere', 'Panzi', 'Nguba', 'Muhumba'].map(
    (n) => district('bukavu', n),
  ),
  ...['Lumumba', 'Mudzipela', 'Bankoko', 'Nyakasanza', 'Rwambuzi', 'Simbiliabo'].map((n) =>
    district('bunia', n),
  ),
];

export function getCity(cityId: string): City | undefined {
  return CITIES.find((c) => c.id === cityId);
}

export function getDistrictsOfCity(cityId: string): District[] {
  return DISTRICTS.filter((d) => d.cityId === cityId);
}

export function getDistrict(districtId: string): District | undefined {
  return DISTRICTS.find((d) => d.id === districtId);
}
