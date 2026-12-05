'use client';

import { KeyRound, Phone } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Badge, Button, Card, Field, Notice } from '@/components/ui';
import { DEMO_ACCOUNTS, DEMO_OTP, type OtpRequestResult } from '@/data';
import { formatRdcPhone, loginSchema, otpSchema } from '@/domain';
import { useForm } from '@/lib/form';
import { homeOf } from '@/lib/routes';
import { useAction, useApp } from '@/lib/providers';

const DEMO = [
  { phone: DEMO_ACCOUNTS.clientKinshasa, label: 'Client, Kinshasa' },
  { phone: DEMO_ACCOUNTS.clientBukavu, label: 'Client, Bukavu' },
  { phone: DEMO_ACCOUNTS.restaurantKinshasa, label: 'Restaurant, Kinshasa' },
  { phone: DEMO_ACCOUNTS.courierKinshasa, label: 'Coursier, Kinshasa' },
  { phone: '+243810000110', label: 'Chauffeur, Kinshasa' },
];

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { layer, user, refreshSession } = useApp();
  const next = params.get('suite');
  const [sent, setSent] = useState<OtpRequestResult>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [wait, setWait] = useState(0);
  const form = useForm(loginSchema, { phone: '' });

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const request = useAction((s, phone: string) => s.auth.requestOtp(phone), {
    onSuccess: (r) => {
      setSent(r);
      setWait(r.resendAvailableInSeconds);
    },
  });
  const verify = useAction((s) => s.auth.verifyOtp(sent!.phone, code), {
    onSuccess: async (session) => {
      await refreshSession();
      const target =
        next && next.startsWith('/') && !next.startsWith('//') ? next : homeOf(session.user);
      router.replace(target);
    },
  });

  if (user && !sent) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <Card>
          <p className="font-semibold">Vous êtes connecté.</p>
          <Button className="mt-4" href={homeOf(user)}>
            Ouvrir mon espace
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto grid grid-cols-1 max-w-5xl gap-8 px-4 py-10 md:grid-cols-2 md:px-6">
      <title>Connexion - Kabi Delivery</title>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          {sent ? 'Code de vérification' : 'Se connecter'}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {sent
            ? `Saisissez le code à 4 chiffres envoyé au ${formatRdcPhone(sent.phone)}.`
            : 'Clients et partenaires se connectent avec leur numéro de téléphone.'}
        </p>
        <Card className="mt-6">
          {sent ? (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = otpSchema.safeParse(code);
                if (!parsed.success) setCodeError(parsed.error.issues[0]?.message);
                else verify.mutate(undefined);
              }}
            >
              <Field
                label="Code reçu par SMS"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                value={code}
                error={codeError}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ''));
                  setCodeError(undefined);
                }}
              />
              {sent.demoCode ? (
                <Notice tone="warning">Démonstration : le code est {sent.demoCode}.</Notice>
              ) : null}
              <Button type="submit" icon={KeyRound} loading={verify.isPending}>
                Valider
              </Button>
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <button
                  type="button"
                  className="text-link disabled:text-text-secondary"
                  disabled={wait > 0 || request.isPending}
                  onClick={() => request.mutate(sent.phone)}
                >
                  {wait > 0 ? `Renvoyer le code dans ${wait} s` : 'Renvoyer le code'}
                </button>
                <button type="button" className="text-link" onClick={() => setSent(undefined)}>
                  Changer de numéro
                </button>
              </div>
            </form>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                form.submit((data) => request.mutate(data.phone));
              }}
            >
              <Field
                label="Numéro de téléphone"
                type="tel"
                autoComplete="tel"
                placeholder="+243 81 000 0001"
                {...form.bind('phone')}
              />
              <Button type="submit" icon={Phone} loading={request.isPending}>
                Recevoir un code
              </Button>
              <p className="text-sm text-text-secondary">
                Pas encore de compte ?{' '}
                <Link href="/inscription" className="text-link underline">
                  Créer un compte
                </Link>
              </p>
            </form>
          )}
        </Card>
        <p className="mt-4 text-sm text-text-secondary">
          Équipe Kabi :{' '}
          <Link href="/admin/connexion" className="text-link underline">
            accès administration
          </Link>
        </p>
      </div>
      {layer.mock && !sent ? (
        <Card title="Comptes de démonstration">
          <p className="mb-3 text-sm text-text-secondary">
            Comptes fictifs, code {DEMO_OTP}. Affichés uniquement en mode démonstration.
          </p>
          <ul className="flex flex-col gap-2">
            {DEMO.map((d) => (
              <li key={d.phone}>
                <button
                  type="button"
                  onClick={() => form.set('phone', formatRdcPhone(d.phone))}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-left text-sm hover:bg-surface-muted"
                >
                  <span className="font-medium">{d.label}</span>
                  <Badge>{formatRdcPhone(d.phone)}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
