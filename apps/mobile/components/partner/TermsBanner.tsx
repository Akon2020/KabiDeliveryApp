import { FileWarning } from 'lucide-react-native';
import React from 'react';
import { Button, Card, Notice } from '@/components/ui';
import { termsNeedAcceptance } from '@/domain';
import { go, useData } from '@/lib/app';
import { usePartner } from '@/lib/partner';

/** Rappel de ré-acceptation après la publication d'une nouvelle version (guide du projet, section B.6). */
export function TermsBanner() {
  const { query, activity, approved } = usePartner();
  const terms = useData(
    ['terms', activity],
    (s) => s.partnerSpace.listTerms(activity!),
    !!activity && approved,
  );
  const file = query.data;
  if (!approved || !file || !terms.data || !activity) return null;
  if (!termsNeedAcceptance(file.acceptances, terms.data)) return null;
  return (
    <Card style={{ gap: 12 }}>
      <Notice icon={FileWarning} tone="warning">
        Une nouvelle version des conditions a été publiée. Relisez-la et acceptez-la.
      </Notice>
      <Button
        small
        title="Relire et accepter"
        onPress={() => go(`/terms?activity=${activity}&accept=1`)}
      />
    </Card>
  );
}
