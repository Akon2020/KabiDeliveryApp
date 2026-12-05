import { useLocalSearchParams } from 'expo-router';
import { Wrench } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { FavoriteButton, Rating } from '@/components/shop';
import {
  Async,
  Button,
  Card,
  Chip,
  Chips,
  Field,
  IconTile,
  Radio,
  Screen,
  Section,
  styles,
  T,
} from '@/components/ui';
import { formatMoney, type ServiceOffering } from '@/domain';
import { replace, useAction, useData } from '@/lib/app';
import { placeOf } from '@/lib/helpers';

const DAYS = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });

const priceOf = ({ pricing }: ServiceOffering) =>
  pricing.kind === 'quote'
    ? 'Sur devis'
    : `${pricing.kind === 'from' ? 'Dès ' : ''}${formatMoney(pricing.price)}`;

export default function ProviderScreen() {
  const { slug = '' } = useLocalSearchParams<{ slug: string }>();
  const [days] = useState(() =>
    Array.from({ length: 5 }, (_, i) => {
      const date = new Date(Date.now() + (i + 1) * 86_400_000);
      return { value: date.toISOString().slice(0, 10), label: DAYS.format(date) };
    }),
  );
  const [day, setDay] = useState(days[0]?.value ?? '');
  const [time, setTime] = useState<string>();
  const [picked, setPicked] = useState<string>();
  const [notes, setNotes] = useState('');
  const query = useData(['provider', slug], async (s) => {
    const shop = await s.catalog.getStorefront(slug);
    const [partner, offerings] = await Promise.all([
      s.partners.get(shop.partnerId),
      s.bookings.listOfferings(shop.partnerId),
    ]);
    return { shop, partner, offerings };
  });
  const partnerId = query.data?.partner.id ?? '';
  const offering = query.data?.offerings.find((o) => o.id === picked) ?? query.data?.offerings[0];
  const slots = useData(
    ['slots', partnerId, day],
    (s) => s.bookings.listSlots(partnerId, day),
    !!partnerId,
  );
  const book = useAction(
    (s) =>
      s.bookings.create({
        offeringId: offering?.id ?? '',
        // Les créneaux sont exprimés à l'heure de Kinshasa (UTC+1).
        startsAt: new Date(`${day}T${time}:00+01:00`).toISOString(),
        notes: notes.trim() || undefined,
      }),
    { success: 'Demande envoyée au prestataire', onSuccess: (b) => replace(`/booking/${b.id}`) },
  );
  const quote = useAction(
    (s) =>
      s.bookings.requestQuote({ partnerId, offeringId: offering?.id, description: notes.trim() }),
    { success: 'Demande de devis envoyée', onSuccess: () => replace('/quotes') },
  );
  const onQuote = offering?.pricing.kind === 'quote';
  return (
    <Screen
      right={partnerId ? <FavoriteButton partnerId={partnerId} /> : undefined}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            style={{ flex: 1 }}
            kind={onQuote ? 'primary' : 'secondary'}
            title="Demander un devis"
            disabled={!offering || notes.trim().length < 5}
            loading={quote.isPending}
            onPress={() => quote.mutate(undefined)}
          />
          {onQuote ? null : (
            <Button
              style={{ flex: 1 }}
              title="Réserver"
              disabled={!offering || !time}
              loading={book.isPending}
              onPress={() => book.mutate(undefined)}
            />
          )}
        </View>
      }
    >
      <Async query={query}>
        {({ shop, partner, offerings }) => (
          <>
            <View style={[styles.row, { gap: 14 }]}>
              <IconTile icon={Wrench} size={64} />
              <View style={{ flex: 1 }}>
                <T v="title" accessibilityRole="header">
                  {shop.name}
                </T>
                <T v="small" color="secondary">
                  {placeOf(shop)}
                </T>
                <Rating value={partner.ratingAverage ?? 0} count={partner.ratingCount} />
              </View>
            </View>
            {shop.description ? <T color="secondary">{shop.description}</T> : null}
            <Section title="Prestations">
              {offerings.map((o) => (
                <Card
                  key={o.id}
                  selected={o.id === offering?.id}
                  onPress={() => setPicked(o.id)}
                  label={o.name}
                  style={[styles.row, { gap: 12 }]}
                >
                  <Radio selected={o.id === offering?.id} />
                  <View style={{ flex: 1 }}>
                    <T v="medium">{o.name}</T>
                    <T v="small" color="secondary">
                      {o.description}
                    </T>
                  </View>
                  <T v="medium">{priceOf(o)}</T>
                </Card>
              ))}
            </Section>
            {onQuote ? null : (
              <Section title="Créneau">
                <Chips
                  scroll
                  value={day}
                  onChange={(d) => {
                    setDay(d);
                    setTime(undefined);
                  }}
                  options={days}
                />
                <Async query={slots} rows={1}>
                  {(list) => (
                    <View style={styles.wrap}>
                      {list.map((s) => (
                        <Chip
                          key={s.time}
                          outline
                          label={s.time}
                          selected={s.time === time}
                          disabled={!s.available}
                          onPress={() => setTime(s.time)}
                        />
                      ))}
                    </View>
                  )}
                </Async>
              </Section>
            )}
            <Field
              label={onQuote ? 'Votre besoin' : 'Précisions (obligatoires pour un devis)'}
              placeholder="Décrivez le travail à réaliser"
              multiline
              value={notes}
              onChangeText={setNotes}
              maxLength={400}
            />
          </>
        )}
      </Async>
    </Screen>
  );
}
