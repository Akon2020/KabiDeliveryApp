'use client';

import { Upload } from 'lucide-react';
import Link from 'next/link';
import { TermsBanner } from '@/components/partner/TermsBanner';
import { Async, Badge, Card, KeyValue, PageHeader, Timeline } from '@/components/ui';
import {
  ACTIVITIES,
  KYC_DOCUMENT_LABELS,
  KYC_DOCUMENT_STATUS,
  PARTNER_STATUS,
  type KycDocument,
} from '@/domain';
import { exactDate } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useAction } from '@/lib/providers';

const PROGRESS = ['submitted', 'under_review', 'approved'] as const;

function DocumentRow({ document }: { document: KycDocument }) {
  const replace = useAction(
    (s, name: string) => s.partnerSpace.replaceDocument(document.type, name),
    { success: 'Document envoyé pour vérification' },
  );
  const meta = KYC_DOCUMENT_STATUS[document.status];
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{KYC_DOCUMENT_LABELS[document.type]}</p>
        <p className="truncate text-sm text-text-secondary">
          {document.fileName}, envoyé le {exactDate(document.uploadedAt)}
        </p>
        {document.rejectionReason ? (
          <p className="text-sm text-danger">{document.rejectionReason}</p>
        ) : null}
      </div>
      <Badge tone={meta.tone}>{meta.label}</Badge>
      {document.status !== 'accepted' ? (
        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-medium hover:bg-surface-muted">
          <Upload className="size-4" aria-hidden />
          Remplacer
          <input
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) replace.mutate(file.name);
            }}
          />
        </label>
      ) : null}
    </li>
  );
}

export default function PartnerFilePage() {
  const { query } = usePartner();
  return (
    <>
      <PageHeader
        title="Documents et conditions"
        subtitle="Suivi du dossier, justificatifs et conditions acceptées."
      />
      <TermsBanner />
      <Async query={query}>
        {({ partner, documents, acceptances }) => {
          const reached = (s: string) => partner.statusHistory.find((h) => h.status === s)?.at;
          return (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.2fr]">
              <Card title="Suivi du dossier">
                <Badge tone={PARTNER_STATUS[partner.status].tone}>
                  {PARTNER_STATUS[partner.status].label}
                </Badge>
                <div className="mt-4">
                  <Timeline
                    steps={PROGRESS.map((s) => {
                      const at = reached(s);
                      return {
                        label: PARTNER_STATUS[s].label,
                        at: at ? exactDate(at) : undefined,
                        done: !!at,
                      };
                    })}
                  />
                </div>
                {partner.statusHistory.at(-1)?.note ? (
                  <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
                    {partner.statusHistory.at(-1)?.note}
                  </p>
                ) : null}
              </Card>
              <Card title="Justificatifs">
                <ul className="divide-y divide-border">
                  {documents.map((d) => (
                    <DocumentRow key={d.id} document={d} />
                  ))}
                </ul>
              </Card>
              <Card title="Conditions acceptées" className="xl:col-span-2">
                {acceptances.length === 0 ? (
                  <p className="text-sm text-text-secondary">Aucune acceptation enregistrée.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {acceptances.map((a) => (
                      <li key={a.id} className="py-2">
                        <KeyValue
                          label={`${ACTIVITIES[a.activityType].label}, ${a.termsVersionIds.length} document(s), via ${a.channel === 'web' ? 'le site' : "l'application"}`}
                          value={exactDate(a.acceptedAt)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href="/partenaire/conditions"
                  className="mt-3 inline-block text-sm text-link underline"
                >
                  Consulter la version acceptée
                </Link>
              </Card>
            </div>
          );
        }}
      </Async>
    </>
  );
}
