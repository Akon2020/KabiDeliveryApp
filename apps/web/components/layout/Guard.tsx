'use client';

import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { LoadingRows } from '@/components/ui';
import type { User } from '@/domain';
import { useApp } from '@/lib/providers';

/**
 * Garde de layout : vérifie la session simulée et le droit d'accès.
 * Simulation d'expérience uniquement : le backend devra appliquer les contrôles réels.
 */
export function Guard({
  allow,
  login = '/connexion',
  denied = '/acces-refuse',
  children,
}: {
  allow: (user: User) => boolean | string;
  login?: string;
  denied?: string;
  children: React.ReactNode;
}) {
  const { user } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const verdict = user ? allow(user) : false;

  useEffect(() => {
    if (!user) router.replace(`${login}?suite=${encodeURIComponent(pathname)}`);
    else if (verdict === false) router.replace(denied);
    else if (typeof verdict === 'string' && verdict !== pathname) router.replace(verdict);
  }, [user, verdict, router, pathname, login, denied]);

  if (verdict !== true) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <LoadingRows />
      </div>
    );
  }
  return <>{children}</>;
}
