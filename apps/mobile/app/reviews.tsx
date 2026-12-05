import { Star } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Async, Button, Card, Field, Hero, Screen, Stars, styles, T } from '@/components/ui';
import type { Review } from '@/domain';
import { useAction, useData, useUser } from '@/lib/app';
import { relativeDay } from '@/lib/helpers';

function ReviewCard({ review }: { review: Review }) {
  const [reply, setReply] = useState('');
  const send = useAction((s) => s.engagement.replyToReview(review.id, reply.trim()), {
    success: 'Réponse publiée',
  });
  return (
    <Card style={{ gap: 8 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T v="strong">{review.authorName}</T>
        <T v="tiny" color="secondary">
          {relativeDay(review.createdAt)}
        </T>
      </View>
      <Stars value={review.rating} size={16} />
      {review.comment ? <T>{review.comment}</T> : null}
      {review.reply ? (
        <T v="small" color="link">
          Votre réponse : {review.reply}
        </T>
      ) : (
        <>
          <Field placeholder="Répondre" value={reply} onChangeText={setReply} maxLength={300} />
          {reply.trim() ? (
            <Button
              small
              title="Publier la réponse"
              loading={send.isPending}
              onPress={() => send.mutate(undefined)}
            />
          ) : null}
        </>
      )}
    </Card>
  );
}

export default function ReviewsScreen() {
  const user = useUser();
  const query = useData(['reviews'], (s) => s.engagement.listReviews(user.partnerId ?? ''));
  return (
    <Screen title="Avis des clients">
      <Async query={query}>
        {(list) =>
          list.length === 0 ? (
            <Hero icon={Star} title="Aucun avis" text="Les avis arrivent après vos opérations." />
          ) : (
            list.map((r) => <ReviewCard key={r.id} review={r} />)
          )
        }
      </Async>
    </Screen>
  );
}
