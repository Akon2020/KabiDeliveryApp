'use client';

import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge, Button, Card, Field } from '@/components/ui';
import { DEMO_ACCOUNTS, DEMO_ADMIN_PASSWORD } from '@/data';
import { ADMIN_ROLE_LABELS, adminLoginSchema, type AdminRole } from '@/domain';
import { Logo } from '@/components/layout/Logo';
import { useForm } from '@/lib/form';
import { useAction, useApp } from '@/lib/providers';

export default function AdminLoginPage() {
  const router = useRouter();
  const next = useSearchParams().get('suite');
  const { layer, refreshSession } = useApp();
  const form = useForm(adminLoginSchema, { email: '', password: '' });
  const login = useAction(
    (s, d: { email: string; password: string }) => s.auth.adminLogin(d.email, d.password),
    {
      onSuccess: async () => {
        await refreshSession();
        router.replace(next?.startsWith('/admin') ? next : '/admin');
      },
    },
  );
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-4 py-10">
      <title>Connexion équipe - Kabi Delivery</title>
      <div className="grid grid-cols-1 w-full max-w-4xl gap-6 md:grid-cols-2">
        <Card>
          <div className="mb-6">
            <Logo />
          </div>
          <h1 className="text-2xl font-semibold">Connexion équipe</h1>
          <p className="mt-1 text-sm text-text-secondary">Administration de Kabi Delivery.</p>
          <form
            className="mt-6 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              form.submit((d) => login.mutate(d));
            }}
          >
            <Field
              label="Adresse e-mail"
              type="email"
              autoComplete="username"
              {...form.bind('email')}
            />
            <Field
              label="Mot de passe"
              type="password"
              autoComplete="current-password"
              {...form.bind('password')}
            />
            <Button type="submit" icon={LogIn} loading={login.isPending}>
              Se connecter
            </Button>
          </form>
          <p className="mt-4 text-sm text-text-secondary">
            Client ou partenaire ?{' '}
            <Link href="/connexion" className="text-link underline">
              Connexion par téléphone
            </Link>
          </p>
        </Card>
        {layer.mock ? (
          <Card title="Comptes de démonstration">
            <p className="mb-3 text-sm text-text-secondary">
              Un compte par rôle interne. Affichés uniquement en mode démonstration.
            </p>
            <ul className="flex flex-col gap-2">
              {(Object.entries(DEMO_ACCOUNTS.admins) as [AdminRole, string][]).map(
                ([role, email]) => (
                  <li key={role}>
                    <button
                      type="button"
                      onClick={() => {
                        form.set('email', email);
                        form.set('password', DEMO_ADMIN_PASSWORD);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-left text-sm hover:bg-surface-muted"
                    >
                      <span className="font-medium">{ADMIN_ROLE_LABELS[role]}</span>
                      <Badge>{email}</Badge>
                    </button>
                  </li>
                ),
              )}
            </ul>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
