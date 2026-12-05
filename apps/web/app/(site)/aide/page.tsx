'use client';

import { HelpCircle, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  Field,
  PageHeader,
  SimulationNote,
  TextArea,
} from '@/components/ui';
import { COMPLAINT_STATUS } from '@/domain';
import { relativeDay } from '@/lib/format';
import { useAction, useApp, useData } from '@/lib/providers';

const FAQ = [
  {
    q: 'Puis-je commander dans plusieurs commerces ?',
    a: 'Oui, dans une même ville. Un seul coursier passe chez chaque commerce, puis chez vous. Chaque commerce confirme sa part.',
  },
  {
    q: 'Quand puis-je annuler une commande ?',
    a: "Tant qu'elle n'est pas en préparation. Ensuite, contactez le support depuis le détail de la commande.",
  },
  {
    q: 'Comment fonctionne le paiement mobile money ?',
    a: 'Vous recevez une demande sur votre téléphone. La commande est transmise aux commerces après la confirmation du paiement.',
  },
  {
    q: 'À quoi sert le code de remise ?',
    a: 'Le coursier vous le demande à la livraison. Sans ce code, la commande ne peut pas être remise.',
  },
  {
    q: 'Qui peut laisser un avis ?',
    a: 'Seuls les clients ayant terminé une commande, un trajet ou un rendez-vous.',
  },
  {
    q: 'Les pharmacies sont-elles disponibles ?',
    a: "Les pharmacies sont visibles et peuvent s'inscrire. La commande de médicaments sera bientôt disponible.",
  },
];

export default function HelpPage() {
  const { user } = useApp();
  const client = user?.role === 'client';
  const complaints = useData(['complaints'], (s) => s.engagement.listMyComplaints(), client);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const send = useAction(
    (s) =>
      s.engagement.createComplaint({ subject: subject.trim(), description: description.trim() }),
    {
      success: 'Réclamation envoyée au support',
      onSuccess: () => {
        setSubject('');
        setDescription('');
        void complaints.refetch();
      },
    },
  );
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <PageHeader title="Centre d'aide" subtitle="Questions fréquentes et contact du support." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <Card title="Questions fréquentes">
          <div className="divide-y divide-border">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
                  <HelpCircle className="size-4 text-link" aria-hidden />
                  {f.q}
                </summary>
                <p className="mt-2 pl-6 text-sm text-text-secondary">{f.a}</p>
              </details>
            ))}
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card title="Signaler un problème">
            {client ? (
              <div className="flex flex-col gap-3">
                <Field label="Sujet" value={subject} onChange={(e) => setSubject(e.target.value)} />
                <TextArea
                  label="Description"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <Button
                  icon={MessageSquareWarning}
                  disabled={subject.trim().length < 3 || description.trim().length < 10}
                  loading={send.isPending}
                  onClick={() => send.mutate(undefined)}
                >
                  Envoyer au support
                </Button>
                <SimulationNote>
                  Le support répond depuis l&apos;administration de démonstration.
                </SimulationNote>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-text-secondary">
                  Connectez-vous pour envoyer une réclamation et suivre son traitement.
                </p>
                <Button href="/connexion?suite=/aide">Se connecter</Button>
              </div>
            )}
          </Card>
          {client ? (
            <Card title="Mes réclamations">
              <Async query={complaints} rows={2}>
                {(list) =>
                  list.length === 0 ? (
                    <p className="text-sm text-text-secondary">Aucune réclamation.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {list.map((c) => (
                        <li key={c.id} className="py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{c.subject}</span>
                            <Badge tone={COMPLAINT_STATUS[c.status].tone}>
                              {COMPLAINT_STATUS[c.status].label}
                            </Badge>
                          </div>
                          <p className="text-xs text-text-secondary">{relativeDay(c.createdAt)}</p>
                          {c.resolution ? <p className="mt-1 text-sm">{c.resolution}</p> : null}
                        </li>
                      ))}
                    </ul>
                  )
                }
              </Async>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
