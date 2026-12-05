'use client';

import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import {
  Async,
  Badge,
  Button,
  KeyValue,
  Modal,
  PageHeader,
  Select,
  TextArea,
} from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { COMPLAINT_STATUS, type Complaint, type ComplaintStatus } from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

function Treat({ complaint, onClose }: { complaint: Complaint; onClose: () => void }) {
  const allowed = useCan()('admin.complaints.manage');
  const [status, setStatus] = useState<ComplaintStatus>(
    complaint.status === 'open' ? 'in_progress' : complaint.status,
  );
  const [resolution, setResolution] = useState(complaint.resolution ?? '');
  const save = useAction(
    (s) => s.admin.updateComplaint(complaint.id, status, resolution.trim() || undefined),
    { success: 'Réclamation mise à jour', onSuccess: onClose },
  );
  return (
    <Modal
      open
      onClose={onClose}
      title={complaint.subject}
      footer={
        allowed ? (
          <Button
            disabled={['resolved', 'rejected'].includes(status) && resolution.trim().length < 3}
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            Enregistrer
          </Button>
        ) : undefined
      }
    >
      <KeyValue label="Client" value={complaint.authorName} />
      <KeyValue label="Reçue le" value={exactDate(complaint.createdAt)} />
      {complaint.related ? (
        <KeyValue label="Concerne" value={`${complaint.related.kind} ${complaint.related.id}`} />
      ) : null}
      <p className="my-3 rounded-xl bg-surface-muted p-3 text-sm">{complaint.description}</p>
      {allowed ? (
        <div className="flex flex-col gap-3">
          <Select
            label="Statut"
            value={status}
            onChange={setStatus}
            options={(Object.keys(COMPLAINT_STATUS) as ComplaintStatus[]).map((s) => ({
              value: s,
              label: COMPLAINT_STATUS[s].label,
            }))}
          />
          <TextArea
            label="Réponse au client"
            rows={3}
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            hint="Obligatoire pour clore la réclamation."
          />
        </div>
      ) : null}
    </Modal>
  );
}

export default function ComplaintsPage() {
  const query = useData(['admin-complaints'], (s) => s.admin.listComplaints());
  const [open, setOpen] = useState<Complaint>();
  return (
    <Can permission="admin.complaints.view">
      <PageHeader
        title="Réclamations"
        subtitle="Traitement des incidents signalés par les clients."
      />
      <Async query={query}>
        {(list) => (
          <DataTable
            label="Réclamations"
            rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(c) => c.id}
            onRowClick={setOpen}
            search={(c) => `${c.subject} ${c.authorName}`}
            filters={[
              {
                key: 'status',
                label: 'Tous les statuts',
                options: (Object.keys(COMPLAINT_STATUS) as ComplaintStatus[]).map((s) => ({
                  value: s,
                  label: COMPLAINT_STATUS[s].label,
                })),
                match: (c, v) => c.status === v,
              },
            ]}
            columns={[
              {
                key: 'date',
                header: 'Reçue le',
                render: (c) => exactDate(c.createdAt),
                sort: (c) => c.createdAt,
              },
              {
                key: 'subject',
                header: 'Sujet',
                render: (c) => <span className="font-medium">{c.subject}</span>,
              },
              { key: 'author', header: 'Client', render: (c) => c.authorName },
              {
                key: 'status',
                header: 'Statut',
                render: (c) => (
                  <Badge tone={COMPLAINT_STATUS[c.status].tone}>
                    {COMPLAINT_STATUS[c.status].label}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </Async>
      {open ? <Treat complaint={open} onClose={() => setOpen(undefined)} /> : null}
    </Can>
  );
}
