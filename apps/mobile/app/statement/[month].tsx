import { useLocalSearchParams } from 'expo-router';
import { Download } from 'lucide-react-native';
import React from 'react';
import { Paper } from '@/components/Paper';
import { Async, Button, Screen } from '@/components/ui';
import { useAction, useData } from '@/lib/app';
import { sharePdf, statementDocument, type DocumentModel } from '@/lib/pdf';

export default function StatementScreen() {
  const { month = '' } = useLocalSearchParams<{ month: string }>();
  const query = useData(['statement', month], async (s) =>
    statementDocument(await s.partnerSpace.statement(month)),
  );
  const share = useAction((_s, doc: DocumentModel) => sharePdf([doc]));
  return (
    <Screen
      title="Relevé"
      footer={
        <Button
          title="Télécharger ou partager le PDF"
          icon={Download}
          disabled={!query.data}
          loading={share.isPending}
          onPress={() => query.data && share.mutate(query.data)}
        />
      }
    >
      <Async query={query}>{(doc) => <Paper doc={doc} />}</Async>
    </Screen>
  );
}
