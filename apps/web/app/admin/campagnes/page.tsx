'use client';

import { Send } from 'lucide-react';
import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, Card, Field, PageHeader, Select, TextArea } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { CITIES, getCity, type Campaign } from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const AUDIENCES: { value: Campaign['audience']; label: string }[] = [
  { value: 'clients', label: 'Clients' },
  { value: 'partners', label: 'Partenaires' },
  { value: 'all', label: 'Tous' },
];

export default function CampaignsPage() {
  const allowed = useCan()('admin.complaints.manage');
  const query = useData(['admin-campaigns'], (s) => s.admin.listCampaigns());
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Campaign['audience']>('clients');
  const [cityId, setCity] = useState('');
  const send = useAction(
    (s) =>
      s.admin.sendCampaign({
        title: title.trim(),
        body: body.trim(),
        audience,
        cityId: cityId || undefined,
      }),
    {
      success: 'Campagne envoyée en notification',
      onSuccess: () => {
        setTitle('');
        setBody('');
      },
    },
  );
  return (
    <Can permission="admin.complaints.view">
      <PageHeader
        title="Campagnes"
        subtitle="Notifications envoyées aux clients et aux partenaires."
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <Async query={query}>
          {(list) => (
            <DataTable
              label="Campagnes"
              rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
              rowKey={(c) => c.id}
              columns={[
                {
                  key: 'title',
                  header: 'Titre',
                  render: (c) => <span className="font-medium">{c.title}</span>,
                },
                {
                  key: 'audience',
                  header: 'Public',
                  render: (c) => AUDIENCES.find((a) => a.value === c.audience)?.label,
                },
                {
                  key: 'city',
                  header: 'Ville',
                  render: (c) => (c.cityId ? getCity(c.cityId)?.name : 'Toutes'),
                },
                {
                  key: 'sent',
                  header: 'Envoyée le',
                  render: (c) => (c.sentAt ? exactDate(c.sentAt) : ''),
                },
                {
                  key: 'status',
                  header: 'Statut',
                  render: (c) => (
                    <Badge tone={c.status === 'sent' ? 'success' : 'neutral'}>
                      {c.status === 'sent' ? 'Envoyée' : 'Brouillon'}
                    </Badge>
                  ),
                },
              ]}
            />
          )}
        </Async>
        {allowed ? (
          <Card title="Nouvelle campagne">
            <div className="flex flex-col gap-4">
              <Field label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} />
              <TextArea
                label="Message"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <Select label="Public" value={audience} onChange={setAudience} options={AUDIENCES} />
              <Select
                label="Ville"
                value={cityId}
                onChange={setCity}
                placeholder="Toutes les villes"
                options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
              />
              <Button
                icon={Send}
                disabled={title.trim().length < 3 || body.trim().length < 10}
                loading={send.isPending}
                onClick={() => send.mutate(undefined)}
              >
                Envoyer
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </Can>
  );
}
