'use client';

import { ShieldAlert } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';
import { homeOf } from '@/lib/routes';
import { useApp, useLogout } from '@/lib/providers';

export default function AccessDeniedPage() {
  const { user } = useApp();
  const logout = useLogout('/connexion');
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <title>Accès refusé - Kabi Delivery</title>
      <Card>
        <EmptyState
          icon={ShieldAlert}
          title="Accès refusé"
          text="Votre profil ne donne pas accès à cette page. Connectez-vous avec un autre compte ou revenez à votre espace."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {user ? (
                <Button href={homeOf(user)}>Mon espace</Button>
              ) : (
                <Button href="/">Accueil</Button>
              )}
              {user ? (
                <Button kind="secondary" onClick={() => logout.mutate(undefined)}>
                  Changer de compte
                </Button>
              ) : null}
            </div>
          }
        />
      </Card>
    </div>
  );
}
