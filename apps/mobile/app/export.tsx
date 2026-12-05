import { Check, Download, Eye } from 'lucide-react-native';
import React, { useState } from 'react';
import { Button, Card, Checkbox, Chips, Field, Hero, Screen, Section } from '@/components/ui';
import type { ActivityKind } from '@/domain';
import { useAction } from '@/lib/app';
import {
  activityDocument,
  orderReceipt,
  previewPdf,
  rideReceipt,
  sharePdf,
  type DocumentModel,
} from '@/lib/pdf';

const PERIODS = [
  { value: 7, label: '7 jours' },
  { value: 30, label: '30 jours' },
  { value: 90, label: '3 mois' },
  { value: 365, label: '1 an' },
];
const CONTENT: { kind: ActivityKind; label: string }[] = [
  { kind: 'order', label: 'Commandes' },
  { kind: 'ride', label: 'Trajets' },
  { kind: 'parcel', label: 'Colis' },
  { kind: 'payment', label: 'Paiements' },
  { kind: 'account', label: 'Connexions et modifications du compte' },
];
const format = (date: Date) => date.toLocaleDateString('fr-FR');
const daysAgo = (n: number) => format(new Date(Date.now() - n * 86_400_000));

/** Lit une date JJ/MM/AAAA à l'heure de Kinshasa. */
function parse(text: string, time: string): string | null {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, d = '', m = '', y = ''] = match;
  const date = new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T${time}+01:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function ExportScreen() {
  const [period, setPeriod] = useState<number | undefined>(30);
  const [from, setFrom] = useState(() => daysAgo(30));
  const [to, setTo] = useState(() => daysAgo(0));
  const [kinds, setKinds] = useState<ActivityKind[]>(CONTENT.map((c) => c.kind));
  const [receipts, setReceipts] = useState(false);
  const [documents, setDocuments] = useState<DocumentModel[] | null>(null);
  const start = parse(from, '00:00:00');
  const end = parse(to, '23:59:59');
  const generate = useAction(
    async (s) => {
      const entries = await s.account.listActivity({
        kinds,
        from: start ?? undefined,
        to: end ?? undefined,
      });
      const result = [activityDocument(entries, from, to)];
      if (!receipts) return result;
      const payments = (await s.payments.listMine({ pageSize: 500 })).results;
      for (const entry of entries) {
        if (!entry.hasReceipt || !entry.link || entry.kind === 'payment') continue;
        const { kind, id } = entry.link;
        result.push(
          kind === 'ride'
            ? rideReceipt(await s.rides.get(id))
            : orderReceipt(
                await s.orders.get(id),
                payments.find((p) => p.payable.id === id && p.status === 'success'),
              ),
        );
      }
      return result;
    },
    { onSuccess: setDocuments },
  );
  const share = useAction((_s, docs: DocumentModel[]) => sharePdf(docs));
  const preview = useAction((_s, docs: DocumentModel[]) => previewPdf(docs));
  if (documents) {
    return (
      <Screen
        title="Export"
        footer={
          <>
            <Button
              title="Enregistrer ou partager"
              icon={Download}
              loading={share.isPending}
              onPress={() => share.mutate(documents)}
            />
            <Button
              title="Ouvrir"
              icon={Eye}
              kind="secondary"
              onPress={() => preview.mutate(documents)}
            />
            <Button title="Nouvel export" kind="ghost" onPress={() => setDocuments(null)} />
          </>
        }
      >
        <Hero
          icon={Check}
          title="Votre PDF est prêt"
          text={`Activité du ${from} au ${to}, ${documents.length - 1} reçu(s) joint(s).`}
        />
      </Screen>
    );
  }
  return (
    <Screen
      title="Exporter mon activité"
      footer={
        <Button
          title="Générer le PDF"
          disabled={!start || !end || start > end || kinds.length === 0}
          loading={generate.isPending}
          onPress={() => generate.mutate(undefined)}
        />
      }
    >
      <Section title="Période">
        <Chips
          value={period}
          options={PERIODS}
          onChange={(days) => {
            setPeriod(days);
            setFrom(daysAgo(days));
            setTo(daysAgo(0));
          }}
        />
        <Field
          label="Du"
          placeholder="JJ/MM/AAAA"
          value={from}
          error={start ? undefined : 'Date au format JJ/MM/AAAA.'}
          onChangeText={(v) => {
            setFrom(v);
            setPeriod(undefined);
          }}
        />
        <Field
          label="Au"
          placeholder="JJ/MM/AAAA"
          value={to}
          error={
            !end
              ? 'Date au format JJ/MM/AAAA.'
              : start && start > end
                ? 'La fin précède le début.'
                : undefined
          }
          onChangeText={(v) => {
            setTo(v);
            setPeriod(undefined);
          }}
        />
      </Section>
      <Section title="Contenu">
        <Card style={{ gap: 14 }}>
          {CONTENT.map((c) => (
            <Checkbox
              key={c.kind}
              checked={kinds.includes(c.kind)}
              onChange={(on) =>
                setKinds((k) => (on ? [...k, c.kind] : k.filter((x) => x !== c.kind)))
              }
            >
              {c.label}
            </Checkbox>
          ))}
        </Card>
        <Card>
          <Checkbox checked={receipts} onChange={setReceipts}>
            Joindre les reçus, une page par opération
          </Checkbox>
        </Card>
      </Section>
    </Screen>
  );
}
