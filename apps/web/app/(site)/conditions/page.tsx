'use client';

import { useSearchParams } from 'next/navigation';
import { TermsText } from '@/components/TermsText';
import { Card, Notice, PageHeader } from '@/components/ui';
import {
  TERMS_ACCEPTANCE,
  TERMS_COMMON,
  TERMS_COMMON_TITLE,
  TERMS_DOCUMENT,
  TERMS_INTRO,
  TERMS_SERVICE_SECTIONS,
} from '@/domain';

export default function TermsPage() {
  const focus = useSearchParams().get('section');
  const sections = Object.values(TERMS_SERVICE_SECTIONS);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <PageHeader
        title="Conditions de partenariat"
        subtitle={`${TERMS_DOCUMENT.title}, ${TERMS_DOCUMENT.country}`}
      />
      <div className="flex flex-col gap-6">
        <Notice tone="warning">
          Version {TERMS_DOCUMENT.version} (À compléter), date d&apos;application{' '}
          {TERMS_DOCUMENT.effectiveDate} (À compléter). Les champs entre crochets restent à
          compléter.
        </Notice>
        <Card>
          <TermsText paragraphs={TERMS_INTRO} />
        </Card>
        <Card title={`1. ${TERMS_COMMON_TITLE}`}>
          <TermsText paragraphs={TERMS_COMMON} />
        </Card>
        {sections.map((s) => (
          <Card
            key={s.number}
            title={`${s.number} ${s.title}`}
            className={focus === s.number ? 'border-teal' : undefined}
          >
            <div id={`section-${s.number}`}>
              <TermsText paragraphs={s.paragraphs} />
            </div>
          </Card>
        ))}
        <Card title={TERMS_ACCEPTANCE.title}>
          <TermsText
            paragraphs={[
              TERMS_ACCEPTANCE.beforeSending,
              TERMS_ACCEPTANCE.checkbox,
              TERMS_ACCEPTANCE.afterSending,
            ]}
          />
        </Card>
        <Notice>
          Coursiers et prestataires de services : les Conditions ne contiennent pas encore de
          section dédiée. Les conditions communes s&apos;appliquent.
        </Notice>
      </div>
    </div>
  );
}
