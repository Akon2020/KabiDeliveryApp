'use client';

import { Can } from '@/components/admin/Can';
import { Async, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { exactDate } from '@/lib/format';
import { useData } from '@/lib/providers';

export default function AuditPage() {
  const query = useData(['admin-audit'], (s) => s.admin.listAudit());
  return (
    <Can permission="admin.audit.view">
      <PageHeader
        title="Journal d'audit"
        subtitle="Chaque action de l'équipe, datée à la seconde."
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Journal d'audit"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(l) => l.id}
            pageSize={20}
            search={(l) => `${l.actorName} ${l.action} ${l.target.kind} ${l.target.id}`}
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (l) => exactDate(l.createdAt),
                sort: (l) => l.createdAt,
                className: 'whitespace-nowrap',
              },
              { key: 'actor', header: 'Auteur', render: (l) => l.actorName },
              {
                key: 'action',
                header: 'Action',
                render: (l) => <span className="font-medium">{l.action}</span>,
              },
              { key: 'target', header: 'Objet', render: (l) => `${l.target.kind} ${l.target.id}` },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
