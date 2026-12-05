'use client';

import { Can } from '@/components/admin/Can';
import { PartnersTable } from '@/components/admin/PartnersTable';
import { Async, PageHeader } from '@/components/ui';
import { ACTIVITIES } from '@/domain';
import { useData } from '@/lib/providers';

export default function CouriersPage() {
  const query = useData(['admin-partners'], (s) => s.admin.listPartners());
  return (
    <Can permission="admin.partners.view">
      <PageHeader
        title="Coursiers et conducteurs"
        subtitle="Partenaires de livraison et de transport."
      />
      <Async query={query}>
        {(list) => (
          <PartnersTable
            label="Coursiers et conducteurs"
            rows={list.filter((p) =>
              p.activities.some((a) =>
                ['delivery', 'transport'].includes(ACTIVITIES[a.type].family),
              ),
            )}
          />
        )}
      </Async>
    </Can>
  );
}
