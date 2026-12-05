'use client';

import { Can } from '@/components/admin/Can';
import { PartnersTable } from '@/components/admin/PartnersTable';
import { Async, PageHeader } from '@/components/ui';
import { useData } from '@/lib/providers';

export default function AdminPartnersPage() {
  const query = useData(['admin-partners'], (s) => s.admin.listPartners());
  return (
    <Can permission="admin.partners.view">
      <PageHeader
        title="Partenaires"
        subtitle="Commerces, transporteurs, coursiers et prestataires."
      />
      <Async query={query}>{(list) => <PartnersTable label="Partenaires" rows={list} />}</Async>
    </Can>
  );
}
