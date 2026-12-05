'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card, Field, Select } from '@/components/ui';
import { CITIES, clientRegistrationSchema } from '@/domain';
import { useForm } from '@/lib/form';
import { useAction } from '@/lib/providers';

export default function RegisterPage() {
  const router = useRouter();
  const form = useForm(clientRegistrationSchema, {
    firstName: '',
    lastName: '',
    phone: '',
    cityId: 'kinshasa',
  });
  const register = useAction(
    async (s, data: ReturnType<typeof clientRegistrationSchema.parse>) => {
      const user = await s.account.register(data);
      await s.auth.requestOtp(user.phone ?? data.phone);
      return user;
    },
    {
      success: 'Compte créé. Confirmez votre numéro.',
      onSuccess: () => router.push('/connexion'),
    },
  );
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <title>Créer un compte - Kabi Delivery</title>
      <h1 className="text-3xl font-semibold tracking-tight">Créer un compte</h1>
      <p className="mt-2 text-sm text-text-secondary">
        Un compte client pour commander, envoyer des colis et réserver des prestataires.
      </p>
      <Card className="mt-6">
        <form
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            form.submit((data) => register.mutate(data));
          }}
        >
          <Field label="Prénom" autoComplete="given-name" {...form.bind('firstName')} />
          <Field label="Nom" autoComplete="family-name" {...form.bind('lastName')} />
          <Field
            className="sm:col-span-2"
            label="Téléphone"
            type="tel"
            autoComplete="tel"
            {...form.bind('phone')}
          />
          <Select
            className="sm:col-span-2"
            label="Ville"
            value={form.values.cityId}
            onChange={(v) => form.set('cityId', v)}
            options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
          />
          <p className="text-xs text-text-secondary sm:col-span-2">
            En créant un compte, vous acceptez que vos informations servent à exécuter vos
            commandes. Voir la{' '}
            <Link href="/confidentialite" className="text-link underline">
              notice de confidentialité
            </Link>
            .
          </p>
          <Button type="submit" className="sm:col-span-2" loading={register.isPending}>
            Créer mon compte
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-sm text-text-secondary">
        Déjà inscrit ?{' '}
        <Link href="/connexion" className="text-link underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
