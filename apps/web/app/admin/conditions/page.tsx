'use client';

import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, Card, Field, Modal, Notice, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { ACTIVITIES, TERMS_SERVICE_SECTIONS, type TermsVersion } from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const scopeLabel = (t: TermsVersion) => {
  if (t.scope === 'common') return 'Conditions communes';
  const section = Object.values(TERMS_SERVICE_SECTIONS).find((s) => t.id === `terms_${s.number}`);
  return section ? `${section.number} ${section.title}` : ACTIVITIES[t.scope].label;
};

export default function AdminTermsPage() {
  const allowed = useCan()('admin.terms.publish');
  const terms = useData(['admin-terms'], (s) => s.admin.listTerms());
  const acceptances = useData(['admin-acceptances'], (s) => s.admin.listTermsAcceptances());
  const partners = useData(
    ['admin-partners'],
    (s) => s.admin.listPartners(),
    useCan()('admin.partners.view'),
  );
  const [publishing, setPublishing] = useState<TermsVersion>();
  const [label, setLabel] = useState('');
  const publish = useAction((s) => s.admin.publishTerms(publishing!.id, label.trim()), {
    success: 'Nouvelle version publiée, les partenaires sont invités à la relire',
    onSuccess: () => setPublishing(undefined),
  });
  return (
    <Can permission="admin.dashboard">
      <PageHeader title="Conditions" subtitle="Versions publiées et suivi des acceptations." />
      <div className="mb-4">
        <Notice tone="warning">
          Le texte juridique n&apos;est jamais modifié ici. Les champs entre crochets restent
          affichés avec la mention À compléter.
        </Notice>
      </div>
      <Async query={terms}>
        {(list) => (
          <Card title="Versions" padded={false}>
            <ul className="divide-y divide-border px-5">
              {list.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{scopeLabel(t)}</p>
                    <p className="text-sm text-text-secondary">
                      Version {t.versionLabel}, publiée le {exactDate(t.publishedAt)}
                    </p>
                  </div>
                  {t.isCurrent ? <Badge tone="success">En vigueur</Badge> : <Badge>Archivée</Badge>}
                  {allowed && t.isCurrent ? (
                    <Button
                      size="sm"
                      kind="secondary"
                      onClick={() => {
                        setLabel('');
                        setPublishing(t);
                      }}
                    >
                      Publier une version
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Async>
      <h2 className="mb-3 mt-6 text-lg font-semibold">Acceptations</h2>
      <Async query={acceptances}>
        {(list) => (
          <DataTable
            label="Acceptations"
            rows={[...list].sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt))}
            rowKey={(a) => a.id}
            columns={[
              {
                key: 'partner',
                header: 'Partenaire',
                render: (a) =>
                  partners.data?.find((p) => p.id === a.partnerId)?.displayName ?? a.partnerId,
              },
              {
                key: 'activity',
                header: 'Activité',
                render: (a) => ACTIVITIES[a.activityType].label,
              },
              { key: 'docs', header: 'Documents', render: (a) => a.termsVersionIds.length },
              {
                key: 'channel',
                header: 'Canal',
                render: (a) => (a.channel === 'web' ? 'Site' : 'Application'),
              },
              {
                key: 'date',
                header: 'Acceptées le',
                render: (a) => exactDate(a.acceptedAt),
                sort: (a) => a.acceptedAt,
              },
            ]}
          />
        )}
      </Async>
      <Modal
        open={!!publishing}
        onClose={() => setPublishing(undefined)}
        title="Publier une nouvelle version"
        footer={
          <Button
            disabled={label.trim().length < 1}
            loading={publish.isPending}
            onClick={() => publish.mutate(undefined)}
          >
            Publier
          </Button>
        }
      >
        <p className="mb-4 text-sm text-text-secondary">
          {publishing ? scopeLabel(publishing) : ''} : les partenaires actifs reçoivent une
          notification et un bandeau leur demande de relire et d&apos;accepter la nouvelle version.
        </p>
        <Field
          label="Numéro de version"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Par exemple : 1.1"
        />
      </Modal>
    </Can>
  );
}
