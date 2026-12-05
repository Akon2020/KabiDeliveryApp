'use client';

import { TermsText } from '@/components/TermsText';
import { Card, KeyValue, LoadingRows, Notice, PageHeader } from '@/components/ui';
import {
  acceptanceTextFor,
  ACTIVITIES,
  TERMS_COMMON,
  TERMS_COMMON_TITLE,
  TERMS_INTRO,
  termsSectionFor,
} from '@/domain';
import { exactDate } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useData } from '@/lib/providers';

export default function PartnerTermsPage() {
  const { file, activity } = usePartner();
  const versions = useData(
    ['terms', activity],
    (s) => s.partnerSpace.listTerms(activity!),
    !!activity,
  );
  if (!file || !activity) return <LoadingRows />;
  const last = file.acceptances.at(-1);
  const section = termsSectionFor(activity);
  return (
    <>
      <PageHeader
        title="Mes conditions"
        crumbs={[
          { label: 'Documents et conditions', href: '/partenaire/dossier' },
          { label: 'Mes conditions' },
        ]}
      />
      <div className="flex flex-col gap-6">
        <Card>
          <KeyValue label="Activité" value={ACTIVITIES[activity].label} />
          <KeyValue
            label="Acceptées le"
            value={last ? exactDate(last.acceptedAt) : 'Non acceptées'}
          />
          {versions.data?.map((v) => (
            <KeyValue
              key={v.id}
              label={v.scope === 'common' ? 'Conditions communes' : 'Conditions du service'}
              value={`Version ${v.versionLabel}, publiée le ${exactDate(v.publishedAt)}`}
            />
          ))}
        </Card>
        <Card>
          <TermsText paragraphs={TERMS_INTRO} />
        </Card>
        <Card title={TERMS_COMMON_TITLE}>
          <TermsText paragraphs={TERMS_COMMON} />
        </Card>
        {section ? (
          <Card title={`${section.number} ${section.title}`}>
            <TermsText paragraphs={section.paragraphs} />
          </Card>
        ) : (
          <Notice tone="warning">Conditions du service : À compléter.</Notice>
        )}
        <Card title="Formule acceptée">
          <p className="text-sm">{acceptanceTextFor(ACTIVITIES[activity].label)}</p>
        </Card>
      </div>
    </>
  );
}
