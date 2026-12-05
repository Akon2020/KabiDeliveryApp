'use client';

import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, PageHeader, Stars } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

export default function AdminReviewsPage() {
  const allowed = useCan();
  const query = useData(['admin-reviews'], (s) => s.admin.listReviews());
  const toggle = useAction(
    (s, x: { id: string; hidden: boolean }) => s.admin.setReviewHidden(x.id, x.hidden),
    { success: 'Avis mis à jour' },
  );
  return (
    <Can permission="admin.complaints.view">
      <PageHeader
        title="Avis et contenus"
        subtitle="Modération des avis publiés par les clients."
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Avis"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(r) => r.id}
            search={(r) => `${r.authorName} ${r.comment ?? ''}`}
            filters={[
              {
                key: 'rating',
                label: 'Toutes les notes',
                options: ['1', '2', '3', '4', '5'].map((n) => ({ value: n, label: `${n} sur 5` })),
                match: (r, v) => String(r.rating) === v,
              },
              {
                key: 'hidden',
                label: 'Tous',
                options: [
                  { value: 'visible', label: 'Visibles' },
                  { value: 'hidden', label: 'Masqués' },
                ],
                match: (r, v) => (v === 'hidden') === !!r.isHidden,
              },
            ]}
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (r) => exactDate(r.createdAt),
                sort: (r) => r.createdAt,
              },
              { key: 'author', header: 'Auteur', render: (r) => r.authorName },
              {
                key: 'rating',
                header: 'Note',
                render: (r) => <Stars value={r.rating} />,
                sort: (r) => r.rating,
              },
              {
                key: 'comment',
                header: 'Commentaire',
                render: (r) => <span className="line-clamp-2">{r.comment ?? ''}</span>,
              },
              {
                key: 'state',
                header: 'État',
                render: (r) =>
                  r.isHidden ? (
                    <Badge tone="danger">Masqué</Badge>
                  ) : (
                    <Badge tone="success">Visible</Badge>
                  ),
              },
              {
                key: 'action',
                header: 'Action',
                render: (r) =>
                  allowed('admin.complaints.manage') ? (
                    <Button
                      size="sm"
                      kind="secondary"
                      onClick={() => toggle.mutate({ id: r.id, hidden: !r.isHidden })}
                    >
                      {r.isHidden ? 'Rétablir' : 'Masquer'}
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </Async>
    </Can>
  );
}
