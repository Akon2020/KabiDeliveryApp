import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { TermsText } from '@/components/TermsText';
import { Card, Chips, Notice, Screen, Section } from '@/components/ui';
import {
  TERMS_COMMON,
  TERMS_COMMON_TITLE,
  TERMS_DOCUMENT,
  TERMS_INTRO,
  TERMS_SERVICE_SECTIONS,
  termsSectionFor,
  type PartnerActivityType,
} from '@/domain';

export default function TermsScreen() {
  const { activity } = useLocalSearchParams<{ activity?: PartnerActivityType }>();
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms');
  const sections = activity
    ? [termsSectionFor(activity)].flatMap((s) => s ?? [])
    : Object.values(TERMS_SERVICE_SECTIONS);
  return (
    <Screen title="Conditions">
      <Chips
        value={tab}
        onChange={setTab}
        options={[
          { value: 'terms', label: 'Conditions de partenariat' },
          { value: 'privacy', label: 'Confidentialité' },
        ]}
      />
      {tab === 'privacy' ? (
        <Notice tone="warning">
          {"La notice de confidentialité et les conditions d'utilisation clients sont à compléter."}
        </Notice>
      ) : (
        <>
          <Card>
            <TermsText
              paragraphs={[
                `${TERMS_DOCUMENT.title}, ${TERMS_DOCUMENT.country}. Version ${TERMS_DOCUMENT.version}, applicable le ${TERMS_DOCUMENT.effectiveDate}.`,
                ...TERMS_INTRO,
              ]}
            />
          </Card>
          <Section title={TERMS_COMMON_TITLE}>
            <Card>
              <TermsText paragraphs={TERMS_COMMON} />
            </Card>
          </Section>
          {sections.map((s) => (
            <Section key={s.number} title={`${s.number} ${s.title}`}>
              <Card>
                <TermsText paragraphs={s.paragraphs} />
              </Card>
            </Section>
          ))}
          {activity && sections.length === 0 ? (
            <Notice tone="warning">Conditions du service : À compléter.</Notice>
          ) : null}
        </>
      )}
    </Screen>
  );
}
