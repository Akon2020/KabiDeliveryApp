'use client';

import { FileText } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import { Async, Badge, Button, Card, ConfirmDialog, KeyValue, PageHeader } from '@/components/ui';
import {
  ACTIVITIES,
  canTransition,
  formatRdcPhone,
  KYC_DOCUMENT_LABELS,
  KYC_DOCUMENT_STATUS,
  PARTNER_STATUS,
  PARTNER_TRANSITIONS,
  type KycDocument,
  type PartnerStatus,
} from '@/domain';
import { exactDate, placeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const DECISIONS: {
  status: PartnerStatus;
  label: string;
  kind: 'primary' | 'secondary' | 'danger';
  reason?: string;
  text: string;
}[] = [
  {
    status: 'under_review',
    label: 'Commencer la vérification',
    kind: 'secondary',
    text: 'Le partenaire est informé que son dossier est en cours de vérification.',
  },
  {
    status: 'approved',
    label: 'Approuver et activer',
    kind: 'primary',
    text: 'Le compte est activé et les offres approuvées deviennent visibles.',
  },
  {
    status: 'changes_requested',
    label: 'Demander des corrections',
    kind: 'secondary',
    reason: 'Corrections attendues',
    text: 'Le partenaire reçoit la liste des corrections à apporter.',
  },
  {
    status: 'rejected',
    label: 'Refuser le dossier',
    kind: 'danger',
    reason: 'Motif du refus',
    text: 'Le dossier est refusé. Le partenaire est informé du motif.',
  },
  {
    status: 'suspended',
    label: 'Suspendre',
    kind: 'danger',
    reason: 'Motif de la suspension',
    text: 'Les offres ne sont plus visibles et le partenaire ne reçoit plus de demandes.',
  },
  {
    status: 'terminated',
    label: 'Mettre fin au partenariat',
    kind: 'danger',
    reason: 'Motif',
    text: 'Les opérations acceptées et les paiements dus restent à régler.',
  },
];

function DocumentRow({ document, canDecide }: { document: KycDocument; canDecide: boolean }) {
  const [rejecting, setRejecting] = useState(false);
  const decide = useAction(
    (s, x: { status: KycDocument['status']; reason?: string }) =>
      s.admin.decideDocument(document.id, x.status, x.reason),
    {
      success: 'Justificatif mis à jour',
      onSuccess: () => setRejecting(false),
    },
  );
  const meta = KYC_DOCUMENT_STATUS[document.status];
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <FileText className="size-5 text-link" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{KYC_DOCUMENT_LABELS[document.type]}</p>
        <p className="truncate text-sm text-text-secondary">
          {document.fileName}, {exactDate(document.uploadedAt)}
        </p>
        {document.rejectionReason ? (
          <p className="text-sm text-danger">{document.rejectionReason}</p>
        ) : null}
      </div>
      <Badge tone={meta.tone}>{meta.label}</Badge>
      {canDecide && document.status === 'pending' ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => decide.mutate({ status: 'accepted' })}>
            Valider
          </Button>
          <Button size="sm" kind="secondary" onClick={() => setRejecting(true)}>
            À remplacer
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        onConfirm={(reason) => decide.mutate({ status: 'rejected', reason })}
        title="Demander un autre justificatif"
        reasonLabel="Motif"
        confirmLabel="Envoyer"
        loading={decide.isPending}
      />
    </li>
  );
}

export default function PartnerFilePage() {
  const { id } = useParams<{ id: string }>();
  const allowed = useCan();
  const query = useData(['admin-partner', id], (s) => s.admin.getPartnerFile(id));
  const [decision, setDecision] = useState<(typeof DECISIONS)[number]>();
  const decide = useAction(
    (s, x: { status: PartnerStatus; reason: string }) =>
      s.admin.decidePartner(id, x.status, x.reason),
    {
      success: 'Décision enregistrée',
      onSuccess: () => setDecision(undefined),
    },
  );
  return (
    <Can permission="admin.kyc.view">
      <Async query={query}>
        {({ partner, documents, vehicles, acceptances, storefront }) => {
          const available = DECISIONS.filter(
            (d) =>
              canTransition(PARTNER_TRANSITIONS, partner.status, d.status) &&
              allowed(
                ['suspended', 'terminated'].includes(d.status)
                  ? 'admin.partners.suspend'
                  : 'admin.kyc.decide',
              ),
          );
          const reactivate = partner.status === 'suspended' && allowed('admin.kyc.decide');
          return (
            <>
              <PageHeader
                title={partner.displayName}
                subtitle={partner.activities.map((a) => ACTIVITIES[a.type].label).join(', ')}
                crumbs={[
                  { label: 'Partenaires', href: '/admin/partenaires' },
                  { label: partner.displayName },
                ]}
                actions={
                  <>
                    {available
                      .filter((d) => d.status !== 'approved' || !reactivate)
                      .map((d) => (
                        <Button key={d.status} kind={d.kind} onClick={() => setDecision(d)}>
                          {d.status === 'approved' && partner.status === 'suspended'
                            ? 'Réactiver'
                            : d.label}
                        </Button>
                      ))}
                  </>
                }
              />
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.3fr]">
                <div className="flex flex-col gap-6">
                  <Card title="Fiche">
                    <KeyValue
                      label="Statut"
                      value={
                        <Badge tone={PARTNER_STATUS[partner.status].tone}>
                          {PARTNER_STATUS[partner.status].label}
                        </Badge>
                      }
                    />
                    <KeyValue label="Responsable" value={partner.contactName} />
                    <KeyValue label="Téléphone" value={formatRdcPhone(partner.contactPhone)} />
                    <KeyValue label="Lieu" value={placeOf(partner)} />
                    {partner.address ? <KeyValue label="Adresse" value={partner.address} /> : null}
                    <KeyValue label="Inscrit le" value={exactDate(partner.createdAt)} />
                    {partner.ratingAverage ? (
                      <KeyValue
                        label="Note"
                        value={`${partner.ratingAverage.toFixed(1)} (${partner.ratingCount} avis)`}
                      />
                    ) : null}
                    {storefront ? (
                      <KeyValue
                        label="Vitrine"
                        value={storefront.isPublished ? `/p/${storefront.slug}` : 'Non publiée'}
                      />
                    ) : null}
                  </Card>
                  <Card title="Historique du dossier">
                    <ul className="flex flex-col gap-2 text-sm">
                      {partner.statusHistory.map((h, i) => (
                        <li key={i}>
                          <div className="flex justify-between gap-3">
                            <span className="font-medium">{PARTNER_STATUS[h.status].label}</span>
                            <span className="text-text-secondary">{exactDate(h.at)}</span>
                          </div>
                          {h.note ? <p className="text-text-secondary">{h.note}</p> : null}
                        </li>
                      ))}
                    </ul>
                  </Card>
                  <Card title="Conditions acceptées">
                    {acceptances.length === 0 ? (
                      <p className="text-sm text-text-secondary">Aucune acceptation.</p>
                    ) : (
                      acceptances.map((a) => (
                        <KeyValue
                          key={a.id}
                          label={`${ACTIVITIES[a.activityType].label}, ${a.channel === 'web' ? 'site' : 'application'}`}
                          value={exactDate(a.acceptedAt)}
                        />
                      ))
                    )}
                  </Card>
                </div>
                <div className="flex flex-col gap-6">
                  <Card title="Justificatifs">
                    <p className="mb-2 text-xs text-text-secondary">
                      Images d&apos;exemple en démonstration, jamais des documents réels.
                    </p>
                    <ul className="divide-y divide-border">
                      {documents.map((d) => (
                        <DocumentRow
                          key={d.id}
                          document={d}
                          canDecide={allowed('admin.kyc.decide')}
                        />
                      ))}
                    </ul>
                  </Card>
                  {vehicles.length ? (
                    <Card title="Véhicules">
                      {vehicles.map((v) => (
                        <KeyValue
                          key={v.id}
                          label={`${v.make} ${v.model}, ${v.plate}`}
                          value={`${v.seats} places, ${v.status === 'approved' ? 'validé' : v.status === 'pending' ? 'à vérifier' : 'refusé'}`}
                        />
                      ))}
                    </Card>
                  ) : null}
                </div>
              </div>
            </>
          );
        }}
      </Async>
      <ConfirmDialog
        open={!!decision}
        onClose={() => setDecision(undefined)}
        onConfirm={(reason) => decision && decide.mutate({ status: decision.status, reason })}
        loading={decide.isPending}
        danger={decision?.kind === 'danger'}
        title={decision?.label ?? ''}
        text={decision?.text}
        reasonLabel={decision?.reason}
        confirmLabel="Confirmer"
      />
    </Can>
  );
}
