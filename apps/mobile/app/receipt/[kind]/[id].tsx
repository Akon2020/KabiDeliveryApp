import { useLocalSearchParams } from 'expo-router';
import { Download, Eye } from 'lucide-react-native';
import React from 'react';
import { Paper } from '@/components/Paper';
import { Async, Button, Screen } from '@/components/ui';
import { useAction, useData } from '@/lib/app';
import {
  orderInvoice,
  orderReceipt,
  previewPdf,
  rideReceipt,
  sharePdf,
  type DocumentModel,
} from '@/lib/pdf';

export default function ReceiptScreen() {
  const { kind = 'order', id = '' } = useLocalSearchParams<{ kind: string; id: string }>();
  const query = useData(['receipt', kind, id], async (s): Promise<DocumentModel> => {
    if (kind === 'ride') return rideReceipt(await s.rides.get(id));
    const [order, payments] = await Promise.all([
      s.orders.get(id),
      s.payments.listMine({ pageSize: 200 }),
    ]);
    const payment = payments.results.find((p) => p.payable.id === id && p.status === 'success');
    return kind === 'invoice' ? orderInvoice(order, payment) : orderReceipt(order, payment);
  });
  const share = useAction((_s, doc: DocumentModel) => sharePdf([doc]));
  const preview = useAction((_s, doc: DocumentModel) => previewPdf([doc]));
  const doc = query.data;
  return (
    <Screen
      title={doc?.title ?? 'Document'}
      footer={
        <>
          <Button
            title="Télécharger ou partager le PDF"
            icon={Download}
            disabled={!doc}
            loading={share.isPending}
            onPress={() => doc && share.mutate(doc)}
          />
          <Button
            title="Aperçu et impression"
            icon={Eye}
            kind="secondary"
            disabled={!doc}
            onPress={() => doc && preview.mutate(doc)}
          />
        </>
      }
    >
      <Async query={query}>{(d) => <Paper doc={d} />}</Async>
    </Screen>
  );
}
