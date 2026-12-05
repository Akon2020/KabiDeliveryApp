import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { TermsText } from '@/components/TermsText';
import { Button, Card, Checkbox, Chips, Notice, Screen, Section } from '@/components/ui';
import {
  acceptanceTextFor,
  ACTIVITIES,
  TERMS_COMMON,
  TERMS_COMMON_TITLE,
  TERMS_DOCUMENT,
  TERMS_INTRO,
  TERMS_SERVICE_SECTIONS,
  termsNeedAcceptance,
  termsSectionFor,
  type PartnerActivityType,
} from '@/domain';
import { back, useAction, useData } from '@/lib/app';
import { usePartner } from '@/lib/partner';

export default function TermsScreen() {
  const { activity, accept } = useLocalSearchParams<{
    activity?: PartnerActivityType;
    accept?: string;
  }>();
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms');
  const [checked, setChecked] = useState(false);
  const partner = usePartner();
  const terms = useData(
    ['terms', partner.activity],
    (s) => s.partnerSpace.listTerms(partner.activity!),
    accept === '1' && !!partner.activity,
  );
  const mustAccept =
    accept === '1' &&
    partner.approved &&
    !!partner.query.data &&
    !!terms.data &&
    termsNeedAcceptance(partner.query.data.acceptances, terms.data);
  const accepting = useAction((s) => s.partnerSpace.acceptTerms('mobile'), {
    success: 'Conditions acceptées',
    onSuccess: () => back('/'),
  });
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
          {mustAccept && partner.activity ? (
            <Card style={{ gap: 12 }}>
              <Checkbox checked={checked} onChange={setChecked}>
                {acceptanceTextFor(ACTIVITIES[partner.activity].label)}
              </Checkbox>
              <Button
                title="Accepter les conditions"
                disabled={!checked}
                loading={accepting.isPending}
                onPress={() => accepting.mutate(undefined)}
              />
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
