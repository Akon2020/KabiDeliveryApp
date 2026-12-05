'use client';

import { Can } from '@/components/admin/Can';
import { PartnersTable } from '@/components/admin/PartnersTable';
import { Async, PageHeader } from '@/components/ui';
import { useData } from '@/lib/providers';

const QUEUE = ['submitted', 'under_review', 'changes_requested'];

export default function KycPage() {
  const query = useData(['admin-partners'], (s) => s.admin.listPartners());
  return (
    <Can permission="admin.kyc.view">
      <PageHeader
        title="Dossiers KYC"
        subtitle="Dossiers à vérifier avant l'activation des comptes, du plus ancien au plus récent."
      />
      <Async query={query}>
        {(list) => (
          <PartnersTable
            label="Dossiers à vérifier"
            rows={list
              .filter((p) => QUEUE.includes(p.status))
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt))}
          />
        )}
      </Async>
    </Can>
  );
}
