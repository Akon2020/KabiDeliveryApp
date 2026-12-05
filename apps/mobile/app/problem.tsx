import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Async, Badge, Button, Card, Chips, Field, Screen, Section, T } from '@/components/ui';
import { COMPLAINT_STATUS, type Complaint } from '@/domain';
import { back, useAction, useData } from '@/lib/app';
import { relativeDay } from '@/lib/helpers';

const SUBJECTS = [
  'Article manquant',
  'Retard',
  'Article abîmé',
  'Erreur de montant',
  'Comportement',
  'Autre',
];

export default function ProblemScreen() {
  const { kind, id } = useLocalSearchParams<{
    kind?: NonNullable<Complaint['related']>['kind'];
    id?: string;
  }>();
  const [subject, setSubject] = useState(SUBJECTS[0] ?? '');
  const [description, setDescription] = useState('');
  const mine = useData(['complaints'], (s) => s.engagement.listMyComplaints());
  const send = useAction(
    (s) =>
      s.engagement.createComplaint({
        subject,
        description: description.trim(),
        related: kind && id ? { kind, id } : undefined,
      }),
    { success: 'Signalement envoyé au support', onSuccess: () => back('/help') },
  );
  return (
    <Screen
      title="Signaler un problème"
      footer={
        <Button
          title="Envoyer"
          disabled={description.trim().length < 10}
          loading={send.isPending}
          onPress={() => send.mutate(undefined)}
        />
      }
    >
      <Chips
        value={subject}
        onChange={setSubject}
        options={SUBJECTS.map((s) => ({ value: s, label: s }))}
      />
      <Field
        label="Que s'est-il passé ?"
        hint="10 caractères minimum."
        multiline
        maxLength={600}
        value={description}
        onChangeText={setDescription}
      />
      {mine.data?.length ? (
        <Section title="Mes signalements">
          <Async query={mine}>
            {(list) =>
              list.map((c) => (
                <Card key={c.id} style={{ gap: 5 }}>
                  <T v="medium">{c.subject}</T>
                  <T v="small" color="secondary">
                    {relativeDay(c.createdAt)} · {c.description}
                  </T>
                  <Badge {...COMPLAINT_STATUS[c.status]} />
                  {c.resolution ? <T v="small">Réponse : {c.resolution}</T> : null}
                </Card>
              ))
            }
          </Async>
        </Section>
      ) : null}
    </Screen>
  );
}
