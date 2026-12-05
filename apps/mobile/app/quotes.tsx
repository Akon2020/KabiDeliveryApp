import { FileText } from 'lucide-react-native';
import React from 'react';
import { Async, Badge, Card, Hero, KeyValue, Screen, T } from '@/components/ui';
import { useData } from '@/lib/app';
import { relativeDay } from '@/lib/helpers';

export default function QuotesScreen() {
  const query = useData(['quotes'], (s) => s.bookings.listMyQuotes());
  return (
    <Screen title="Mes devis">
      <Async query={query}>
        {(quotes) =>
          quotes.length === 0 ? (
            <Hero icon={FileText} title="Aucun devis" text="Vos demandes de devis arrivent ici." />
          ) : (
            quotes.map((q) => (
              <Card key={q.id} style={{ gap: 6 }}>
                <T v="strong">{q.partnerName}</T>
                <T v="small" color="secondary">
                  {q.description} · {relativeDay(q.createdAt)}
                </T>
                <Badge
                  tone={q.answer ? 'success' : 'warning'}
                  label={q.answer ? 'Réponse reçue' : 'En attente de réponse'}
                />
                {q.answer ? (
                  <>
                    <T>{q.answer.message}</T>
                    <KeyValue strong label="Prix proposé" value={q.answer.price} />
                  </>
                ) : null}
              </Card>
            ))
          )
        }
      </Async>
    </Screen>
  );
}
