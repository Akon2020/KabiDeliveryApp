'use client';

import { Store } from 'lucide-react';
import { Button, Card, Field, KeyValue, PageHeader, Select } from '@/components/ui';
import { CITIES, clientRegistrationSchema, formatRdcPhone } from '@/domain';
import { exactDate } from '@/lib/format';
import { useForm } from '@/lib/form';
import { useAction, useApp, useData, useUser } from '@/lib/providers';

const profileSchema = clientRegistrationSchema.omit({ phone: true });

export default function ProfilePage() {
  const user = useUser();
  const { refreshSession } = useApp();
  const form = useForm(profileSchema, {
    firstName: user.firstName,
    lastName: user.lastName,
    cityId: user.cityId ?? 'kinshasa',
  });
  const activity = useData(['activity', 'account'], (s) =>
    s.account.listActivity({ kinds: ['account'] }),
  );
  const save = useAction(
    (s, data: ReturnType<typeof profileSchema.parse>) => s.account.updateProfile(data),
    {
      success: 'Profil enregistré',
      onSuccess: () => void refreshSession(),
    },
  );
  return (
    <>
      <PageHeader title="Profil et sécurité" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Informations personnelles">
          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              form.submit((d) => save.mutate(d));
            }}
          >
            <Field label="Prénom" {...form.bind('firstName')} />
            <Field label="Nom" {...form.bind('lastName')} />
            <Field
              label="Téléphone"
              value={formatRdcPhone(user.phone ?? '')}
              disabled
              hint="Le numéro sert à la connexion et ne se modifie pas ici."
            />
            <Select
              label="Ville"
              value={form.values.cityId}
              onChange={(v) => form.set('cityId', v)}
              options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Button
              type="submit"
              className="sm:col-span-2 sm:justify-self-start"
              loading={save.isPending}
            >
              Enregistrer
            </Button>
          </form>
        </Card>
        <Card title="Activité partenaire">
          <p className="mb-4 text-sm text-text-secondary">
            Vous vendez, conduisez, livrez ou proposez un service ? Ajoutez une activité de
            partenaire à votre compte.
          </p>
          {user.partnerId ? (
            <Button href="/partenaire" icon={Store}>
              Ouvrir mon espace partenaire
            </Button>
          ) : (
            <Button href="/devenir-partenaire/inscription" icon={Store}>
              Devenir partenaire
            </Button>
          )}
        </Card>
        <Card title="Connexions et modifications" className="xl:col-span-2">
          {activity.data?.length ? (
            <ul className="divide-y divide-border text-sm">
              {activity.data.slice(0, 8).map((a) => (
                <li key={a.id}>
                  <KeyValue label={`${a.title}, ${a.detail}`} value={exactDate(a.at)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">Aucun événement.</p>
          )}
        </Card>
      </div>
    </>
  );
}
