'use client';

import { Lock } from 'lucide-react';
import { Button, Card, EmptyState, LoadingRows } from '@/components/ui';
import { usePartner } from '@/lib/partner';

/** Les modules opérationnels s'ouvrent après l'activation du compte (Conditions, R1). */
export function RequireApproved({ children }: { children: React.ReactNode }) {
  const { partner, approved } = usePartner();
  if (!partner) return <LoadingRows />;
  if (approved) return <>{children}</>;
  return (
    <Card>
      <EmptyState
        icon={Lock}
        title="Disponible après l'activation du compte"
        text="Kabi vérifie votre dossier avant d'activer votre compte et de publier vos offres."
        action={<Button href="/partenaire/dossier">Suivre mon dossier</Button>}
      />
    </Card>
  );
}
