'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { RequireApproved } from '@/components/partner/Locked';
import { Async, Button, Card, EmptyState, PageHeader, Stars, TextArea } from '@/components/ui';
import type { Review } from '@/domain';
import { relativeDay } from '@/lib/format';
import { usePartner } from '@/lib/partner';
import { useAction, useData } from '@/lib/providers';

function ReviewCard({ review }: { review: Review }) {
  const [reply, setReply] = useState('');
  const send = useAction((s) => s.engagement.replyToReview(review.id, reply.trim()), {
    success: 'Réponse publiée',
  });
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{review.authorName}</p>
          <Stars value={review.rating} />
        </div>
        <span className="text-xs text-text-secondary">{relativeDay(review.createdAt)}</span>
      </div>
      {review.comment ? <p className="mt-2 text-sm">{review.comment}</p> : null}
      {review.tags?.length ? (
        <p className="mt-1 text-xs text-text-secondary">{review.tags.join(', ')}</p>
      ) : null}
      {review.reply ? (
        <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
          Votre réponse : {review.reply}
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <TextArea
            label="Répondre publiquement"
            rows={2}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          <Button
            size="sm"
            className="self-start"
            disabled={reply.trim().length < 3}
            loading={send.isPending}
            onClick={() => send.mutate(undefined)}
          >
            Publier la réponse
          </Button>
        </div>
      )}
    </Card>
  );
}

export default function ReviewsPage() {
  const { partner } = usePartner();
  const query = useData(
    ['reviews', partner?.id],
    (s) => s.engagement.listReviews(partner!.id),
    !!partner,
  );
  return (
    <>
      <PageHeader
        title="Avis clients"
        subtitle="Seuls les clients ayant terminé une transaction peuvent publier un avis."
      />
      <RequireApproved>
        <Async query={query}>
          {(list) =>
            list.length === 0 ? (
              <Card>
                <EmptyState icon={Star} title="Aucun avis pour le moment" />
              </Card>
            ) : (
              <>
                <Card className="mb-4">
                  <div className="flex items-center gap-4">
                    <p className="text-4xl font-semibold">
                      {(list.reduce((n, r) => n + r.rating, 0) / list.length)
                        .toFixed(1)
                        .replace('.', ',')}
                    </p>
                    <div>
                      <Stars
                        value={list.reduce((n, r) => n + r.rating, 0) / list.length}
                        size="md"
                      />
                      <p className="text-sm text-text-secondary">{list.length} avis</p>
                    </div>
                  </div>
                </Card>
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {list.map((r) => (
                    <ReviewCard key={r.id} review={r} />
                  ))}
                </div>
              </>
            )
          }
        </Async>
      </RequireApproved>
    </>
  );
}
