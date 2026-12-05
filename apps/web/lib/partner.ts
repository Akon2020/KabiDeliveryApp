'use client';

import { ACTIVITIES, type PartnerFamily } from '@/domain';
import { useData, useUser } from './providers';

/** Dossier du partenaire connecté et famille d'activité, qui détermine ses pages. */
export function usePartner() {
  const user = useUser();
  const query = useData(['partner-file'], (s) => s.partnerSpace.getMyFile(), !!user.partnerId);
  const partner = query.data?.partner;
  const activity = partner?.activities[0]?.type;
  const family: PartnerFamily = activity ? ACTIVITIES[activity].family : 'commerce';
  return {
    query,
    file: query.data,
    partner,
    activity,
    family,
    approved: partner?.status === 'approved',
  };
}
