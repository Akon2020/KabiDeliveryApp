import { z } from 'zod';
import { normalizeRdcPhone } from '../format';

/** Messages d'erreur des formulaires. Libellés à garder identiques dans l'application web. */
export const MESSAGES = {
  required: 'Ce champ est obligatoire.',
  phone: 'Saisissez un numéro congolais valide, par exemple 081 000 0001.',
  otp: 'Le code contient 4 chiffres.',
  positive: 'La valeur doit être supérieure à zéro.',
  integer: 'Saisissez un nombre entier.',
  email: 'Saisissez une adresse e-mail valide.',
  terms: 'Vous devez accepter les conditions pour envoyer votre demande.',
} as const;

export const requiredText = (max = 200) =>
  z.string().trim().min(1, MESSAGES.required).max(max, `${max} caractères maximum.`);

/** Numéro RDC, transformé en +243XXXXXXXXX. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, MESSAGES.required)
  .transform((value, ctx) => {
    const normalized = normalizeRdcPhone(value);
    if (!normalized) {
      ctx.addIssue({ code: 'custom', message: MESSAGES.phone });
      return z.NEVER;
    }
    return normalized;
  });

export const otpSchema = z.string().regex(/^\d{4}$/, MESSAGES.otp);

export const emailSchema = z.string().trim().email(MESSAGES.email);

export const amountSchema = z
  .number({ error: MESSAGES.required })
  .int(MESSAGES.integer)
  .positive(MESSAGES.positive);

export const stockSchema = z.number({ error: MESSAGES.required }).int(MESSAGES.integer).min(0);

export const addressSchema = z.object({
  label: z.string().trim().max(60).optional(),
  line: requiredText(200),
  details: z.string().trim().max(200).optional(),
  cityId: requiredText(40),
  districtId: z.string().optional(),
});

export const loginSchema = z.object({
  phone: phoneSchema,
});

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: otpSchema,
});

export const clientRegistrationSchema = z.object({
  firstName: requiredText(60),
  lastName: requiredText(60),
  phone: phoneSchema,
  cityId: requiredText(40),
});

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, '8 caractères minimum.'),
});

export const productSchema = z
  .object({
    name: requiredText(120),
    description: z.string().trim().max(1000).default(''),
    category: requiredText(60),
    price: amountSchema,
    stock: stockSchema,
    madeToOrder: z.boolean().default(false),
    leadTimeMinutes: z.number().int().positive().optional(),
    portion: z.string().trim().max(60).optional(),
    allergens: z.array(z.string().trim().min(1)).optional(),
  })
  .refine((p) => !p.madeToOrder || p.leadTimeMinutes !== undefined, {
    message: 'Indiquez le délai de préparation pour un article préparé sur commande.',
    path: ['leadTimeMinutes'],
  });

export const partnerIdentitySchema = z.object({
  displayName: requiredText(120),
  contactFirstName: requiredText(60),
  contactLastName: requiredText(60),
  contactPhone: phoneSchema,
  cityId: requiredText(40),
  districtId: z.string().optional(),
  address: requiredText(200),
});

export const vehicleSchema = z.object({
  kind: z.enum(['car', 'moto', 'tricycle', 'minibus', 'bus']),
  make: requiredText(40),
  model: requiredText(40),
  year: z
    .number({ error: MESSAGES.required })
    .int(MESSAGES.integer)
    .min(1980)
    .max(new Date().getFullYear() + 1),
  color: requiredText(30),
  plate: requiredText(20),
  chassisNumber: requiredText(40),
  seats: z.number({ error: MESSAGES.required }).int(MESSAGES.integer).min(1).max(80),
  ownedByThirdParty: z.boolean(),
});

/** Case d'acceptation obligatoire (Conditions de partenariat, section 3). */
export const termsAcceptanceSchema = z.object({
  accepted: z.literal(true, { error: MESSAGES.terms }),
});

export const parcelSchema = z.object({
  description: requiredText(200),
  weightKg: z.number().positive().max(100).optional(),
  receiverName: requiredText(80),
  receiverPhone: phoneSchema,
  pickup: addressSchema,
  dropoff: addressSchema,
  notes: z.string().trim().max(300).optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

export type LoginInput = z.input<typeof loginSchema>;
export type ProductInput = z.input<typeof productSchema>;
export type PartnerIdentityInput = z.input<typeof partnerIdentitySchema>;
export type VehicleInput = z.input<typeof vehicleSchema>;
export type ParcelInput = z.input<typeof parcelSchema>;

export { z };
