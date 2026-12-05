'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { Button, cx, Modal, TextArea } from '@/components/ui';
import type { Review } from '@/domain';
import { useAction } from '@/lib/providers';

const TAGS = ['Rapide', 'Bien emballé', 'Conforme', 'Aimable', 'Bon rapport qualité-prix'];

/** Avis après une transaction terminée (TASK-303, R12). */
export function ReviewDialog({
  open,
  onClose,
  transaction,
  title,
}: {
  open: boolean;
  onClose: () => void;
  transaction: Review['transaction'];
  title: string;
}) {
  const [rating, setRating] = useState<Review['rating']>(5);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const send = useAction(
    (s) =>
      s.engagement.createReview({
        transaction,
        rating,
        comment: comment.trim() || undefined,
        tags,
      }),
    {
      success: 'Merci pour votre avis',
      onSuccess: onClose,
    },
  );
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button kind="secondary" onClick={onClose}>
            Plus tard
          </Button>
          <Button loading={send.isPending} onClick={() => send.mutate(undefined)}>
            Publier mon avis
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Note" className="flex gap-1">
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} sur 5`}
              onClick={() => setRating(n)}
            >
              <Star
                className={cx('size-8', n <= rating ? 'fill-warning text-warning' : 'text-border')}
                aria-hidden
              />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tags.includes(t)}
              onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}
              className={cx(
                'rounded-full border px-3 py-1 text-sm',
                tags.includes(t) ? 'border-teal bg-teal-50 text-teal-700' : 'border-border',
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <TextArea
          label="Commentaire (facultatif)"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
    </Modal>
  );
}
