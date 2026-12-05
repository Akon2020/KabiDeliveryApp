'use client';

import { ShieldAlert } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui';
import { can, type Permission } from '@/domain';
import { useUser } from '@/lib/providers';

export function useCan() {
  const user = useUser();
  return (permission: Permission) => can(user, permission);
}

/** État "accès refusé" d'une page d'administration (guide du projet, sections F.4 et F.6). */
export function Can({
  permission,
  children,
}: {
  permission: Permission;
  children: React.ReactNode;
}) {
  const allowed = useCan()(permission);
  if (allowed) return <>{children}</>;
  return (
    <Card>
      <EmptyState
        icon={ShieldAlert}
        title="Accès refusé"
        text="Votre rôle ne donne pas accès à ce module. Demandez l'accès à un super administrateur."
      />
    </Card>
  );
}
