import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Chip, Field, Notice, Screen, Stars, styles, T } from '@/components/ui';
import type { Review } from '@/domain';
import { back, useAction } from '@/lib/app';

const TAGS = {
  order: ['Rapide', 'Bien emballé', 'Conforme', 'Coursier poli'],
  ride: ['Conduite prudente', 'Ponctuel', 'Véhicule propre', 'Poli'],
  booking: ['Travail soigné', 'Ponctuel', 'Bon conseil', 'Prix respecté'],
};

export default function ReviewScreen() {
  const { kind = 'order', id = '' } = useLocalSearchParams<{
    kind: Review['transaction']['kind'];
    id: string;
  }>();
  const [rating, setRating] = useState<Review['rating']>();
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const send = useAction(
    (s, value: Review['rating']) =>
      s.engagement.createReview({
        transaction: { kind, id },
        rating: value,
        tags,
        comment: comment.trim() || undefined,
      }),
    { success: 'Merci pour votre avis', onSuccess: () => back('/history') },
  );
  return (
    <Screen
      title="Votre avis"
      footer={
        <Button
          title="Publier mon avis"
          disabled={!rating}
          loading={send.isPending}
          onPress={() => rating && send.mutate(rating)}
        />
      }
    >
      <Card style={{ alignItems: 'center', gap: 14, paddingVertical: 26 }}>
        <T v="heading">
          {kind === 'ride' ? 'Comment était le trajet ?' : "Comment cela s'est passé ?"}
        </T>
        <Stars value={rating ?? 0} onChange={setRating} size={38} />
      </Card>
      <View style={styles.wrap}>
        {(TAGS[kind] ?? TAGS.order).map((tag) => (
          <Chip
            key={tag}
            outline
            label={tag}
            selected={tags.includes(tag)}
            onPress={() =>
              setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]))
            }
          />
        ))}
      </View>
      <Field
        label="Commentaire"
        placeholder="Facultatif"
        multiline
        maxLength={500}
        value={comment}
        onChangeText={setComment}
      />
      <Notice>Seul un client ayant terminé la transaction peut déposer un avis.</Notice>
    </Screen>
  );
}
