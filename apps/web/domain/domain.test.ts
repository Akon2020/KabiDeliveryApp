import {
  acceptanceTextFor,
  termsNeedAcceptance,
  type TermsAcceptance,
  type TermsVersion,
  ACTIVITIES,
  can,
  canTransition,
  CITIES,
  formatMoney,
  formatRdcPhone,
  getDistrictsOfCity,
  normalizeRdcPhone,
  PARTNER_ORDER_TRANSITIONS,
  phoneSchema,
  productSchema,
  termsAcceptanceSchema,
  termsSectionFor,
  TERMS_ACCEPTANCE,
} from './index';

describe('format', () => {
  it('formate les montants en francs congolais', () => {
    expect(formatMoney(12500)).toBe('12 500 FC');
    expect(formatMoney({ amount: 1500000, currency: 'CDF' })).toBe('1 500 000 FC');
    expect(formatMoney(0)).toBe('0 FC');
  });

  it('normalise les numéros congolais', () => {
    expect(normalizeRdcPhone('081 000 0001')).toBe('+243810000001');
    expect(normalizeRdcPhone('810000001')).toBe('+243810000001');
    expect(normalizeRdcPhone('+243 97 123 4567')).toBe('+243971234567');
    expect(normalizeRdcPhone('00243991234567')).toBe('+243991234567');
    expect(normalizeRdcPhone('12345')).toBeNull();
    expect(formatRdcPhone('+243810000001')).toBe('+243 81 000 0001');
  });
});

describe('validation', () => {
  it('transforme le téléphone saisi en format international', () => {
    expect(phoneSchema.parse('0810000001')).toBe('+243810000001');
    expect(phoneSchema.safeParse('abc').success).toBe(false);
  });

  it('exige un délai pour un article préparé sur commande', () => {
    const base = { name: 'Plat', category: 'Plats', price: 5000, stock: 3 };
    expect(productSchema.safeParse({ ...base, madeToOrder: true }).success).toBe(false);
    expect(
      productSchema.safeParse({ ...base, madeToOrder: true, leadTimeMinutes: 20 }).success,
    ).toBe(true);
  });

  it("refuse l'envoi sans acceptation des conditions", () => {
    expect(termsAcceptanceSchema.safeParse({ accepted: false }).success).toBe(false);
    expect(termsAcceptanceSchema.safeParse({ accepted: true }).success).toBe(true);
  });
});

describe('statuts', () => {
  it('autorise uniquement les transitions prévues', () => {
    expect(canTransition(PARTNER_ORDER_TRANSITIONS, 'pending', 'accepted')).toBe(true);
    expect(canTransition(PARTNER_ORDER_TRANSITIONS, 'pending', 'ready')).toBe(false);
    expect(canTransition(PARTNER_ORDER_TRANSITIONS, 'rejected', 'accepted')).toBe(false);
  });
});

describe('permissions', () => {
  it('applique la matrice des rôles internes', () => {
    const finance = { role: 'admin' as const, adminRoles: ['finance' as const] };
    const kyc = { role: 'admin' as const, adminRoles: ['kyc' as const] };
    expect(can(finance, 'admin.finance.export')).toBe(true);
    expect(can(finance, 'admin.kyc.decide')).toBe(false);
    expect(can(kyc, 'admin.kyc.decide')).toBe(true);
    expect(can(kyc, 'admin.finance.view')).toBe(false);
    expect(can({ role: 'client' }, 'admin.dashboard')).toBe(false);
    expect(can(null, 'client.order')).toBe(false);
  });
});

describe('villes et activités', () => {
  it('déclare les 4 villes pilotes avec leurs quartiers', () => {
    expect(CITIES.map((c) => c.id)).toEqual(['kinshasa', 'goma', 'bukavu', 'bunia']);
    for (const city of CITIES) expect(getDistrictsOfCity(city.id).length).toBeGreaterThan(3);
  });

  it('applique les conditions des taxis aux motos et tricycles', () => {
    expect(termsSectionFor('moto')?.number).toBe('2.6');
    expect(termsSectionFor('tricycle')?.number).toBe('2.6');
    expect(termsSectionFor('courier')).toBeNull();
    expect(ACTIVITIES.pharmacy.ordersComingSoon).toBe(true);
  });

  it("insère l'activité dans le texte d'acceptation sans le modifier", () => {
    const text = acceptanceTextFor('Restaurant ou traiteur');
    expect(text).toContain('les Conditions du service Restaurant ou traiteur');
    expect(text.replace('Restaurant ou traiteur', '[activité sélectionnée]')).toBe(
      TERMS_ACCEPTANCE.checkbox,
    );
  });
});

describe('termsNeedAcceptance', () => {
  const versions = [
    { id: 'terms_common', publishedAt: '2026-12-05T10:00:00.000Z' },
  ] as TermsVersion[];
  const accepted = (acceptedAt: string) =>
    [{ id: 'tac_1', acceptedAt, termsVersionIds: ['terms_common'] }] as TermsAcceptance[];

  it('demande une nouvelle acceptation après une publication', () => {
    expect(termsNeedAcceptance(accepted('2026-12-01T10:00:00.000Z'), versions)).toBe(true);
    expect(termsNeedAcceptance(accepted('2026-12-06T10:00:00.000Z'), versions)).toBe(false);
    expect(termsNeedAcceptance([], versions)).toBe(true);
  });
});
