'use client';

import { CalendarDays, FileQuestion, MessageSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Tabs,
} from '@/components/ui';
import { BOOKING_STATUS, formatMoney } from '@/domain';
import { dayOf, relativeDay, timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const QUOTE_LABELS = {
  requested: 'En attente',
  answered: 'Devis reçu',
  accepted: 'Accepté',
  declined: 'Refusé',
  expired: 'Expiré',
} as const;

export default function BookingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'rdv' | 'devis'>('rdv');
  const [cancelId, setCancelId] = useState<string>();
  const bookings = useData(['bookings', 'mine'], (s) => s.bookings.listMine());
  const quotes = useData(['quotes', 'mine'], (s) => s.bookings.listMyQuotes());
  const cancel = useAction((s, id: string) => s.bookings.setStatus(id, 'cancelled'), {
    success: 'Rendez-vous annulé',
    onSuccess: () => setCancelId(undefined),
  });
  const chat = useAction(
    (s, id: string) =>
      s.engagement.openConversation({ kind: 'client_merchant', context: { kind: 'booking', id } }),
    {
      onSuccess: (c) => router.push(`/compte/messages?c=${c.id}`),
    },
  );
  return (
    <>
      <PageHeader
        title="Réservations et devis"
        actions={
          <Button href="/prestataires" icon={CalendarDays}>
            Réserver
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'rdv', label: 'Rendez-vous', count: bookings.data?.length },
          { value: 'devis', label: 'Devis', count: quotes.data?.length },
        ]}
      />
      <div className="mt-4">
        {tab === 'rdv' ? (
          <Async query={bookings}>
            {(list) =>
              list.length === 0 ? (
                <Card>
                  <EmptyState
                    icon={CalendarDays}
                    title="Aucun rendez-vous"
                    action={<Button href="/prestataires">Trouver un prestataire</Button>}
                  />
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {list.map((b) => (
                    <Card key={b.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{b.serviceName}</p>
                          <p className="text-sm text-text-secondary">{b.partnerName}</p>
                        </div>
                        <Badge tone={BOOKING_STATUS[b.status].tone}>
                          {BOOKING_STATUS[b.status].label}
                        </Badge>
                      </div>
                      <p className="mt-3 text-sm">
                        {dayOf(b.startsAt)} à {timeOf(b.startsAt)}
                      </p>
                      {b.notes ? <p className="text-sm text-text-secondary">{b.notes}</p> : null}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          kind="secondary"
                          icon={MessageSquare}
                          onClick={() => chat.mutate(b.id)}
                        >
                          Écrire
                        </Button>
                        {['requested', 'confirmed'].includes(b.status) ? (
                          <Button size="sm" kind="ghost" onClick={() => setCancelId(b.id)}>
                            Annuler
                          </Button>
                        ) : null}
                      </div>
                    </Card>
                  ))}
                </div>
              )
            }
          </Async>
        ) : (
          <Async query={quotes}>
            {(list) =>
              list.length === 0 ? (
                <Card>
                  <EmptyState icon={FileQuestion} title="Aucune demande de devis" />
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {list.map((q) => (
                    <Card key={q.id}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold">{q.partnerName}</p>
                        <Badge
                          tone={
                            q.status === 'answered'
                              ? 'success'
                              : q.status === 'requested'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {QUOTE_LABELS[q.status]}
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm text-text-secondary">{q.description}</p>
                      <p className="mt-1 text-xs text-text-secondary">
                        Demandé {relativeDay(q.createdAt).toLowerCase()}
                      </p>
                      {q.answer ? (
                        <div className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
                          <p className="font-semibold">{formatMoney(q.answer.price)}</p>
                          <p>{q.answer.message}</p>
                          <p className="text-xs text-text-secondary">
                            Valable jusqu&apos;au {dayOf(q.answer.validUntil)}
                          </p>
                        </div>
                      ) : null}
                    </Card>
                  ))}
                </div>
              )
            }
          </Async>
        )}
      </div>
      <ConfirmDialog
        open={!!cancelId}
        onClose={() => setCancelId(undefined)}
        onConfirm={() => cancelId && cancel.mutate(cancelId)}
        loading={cancel.isPending}
        danger
        title="Annuler le rendez-vous"
        text="Le prestataire est prévenu de l'annulation."
        confirmLabel="Annuler le rendez-vous"
      />
    </>
  );
}
