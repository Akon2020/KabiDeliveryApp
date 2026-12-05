import { Download, FileText, Search } from 'lucide-react-native';
import React, { useDeferredValue, useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Button,
  Card,
  Chips,
  Field,
  Hero,
  IconButton,
  IconTile,
  Screen,
  Section,
  styles,
  T,
} from '@/components/ui';
import { formatMoney, type ActivityKind } from '@/domain';
import { go, useData } from '@/lib/app';
import { clockOf, dayOf, LOG_ICONS } from '@/lib/helpers';

const KINDS: { value: ActivityKind | 'all'; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'order', label: 'Commandes' },
  { value: 'ride', label: 'Trajets' },
  { value: 'parcel', label: 'Colis' },
  { value: 'payment', label: 'Paiements' },
  { value: 'account', label: 'Compte' },
];

export default function ActivityScreen() {
  const [kind, setKind] = useState<ActivityKind | 'all'>('all');
  const [text, setText] = useState('');
  const search = useDeferredValue(text.trim());
  const query = useData(['activity', kind, search], (s) =>
    s.account.listActivity({ kinds: kind === 'all' ? undefined : [kind], search }),
  );
  return (
    <Screen
      title="Mon activité"
      footer={<Button title="Exporter en PDF" icon={Download} onPress={() => go('/export')} />}
    >
      <Field
        icon={Search}
        placeholder="Commerce, référence, montant"
        value={text}
        onChangeText={setText}
      />
      <Chips scroll value={kind} onChange={setKind} options={KINDS} />
      <Async query={query}>
        {(entries) => {
          if (entries.length === 0) return <Hero icon={Search} title="Aucune activité trouvée" />;
          const days = [...new Set(entries.map((e) => dayOf(e.at)))];
          return days.map((day) => (
            <Section key={day} title={day}>
              {entries
                .filter((e) => dayOf(e.at) === day)
                .map((e) => {
                  const link = e.link;
                  return (
                    <Card
                      key={e.id}
                      onPress={link ? () => go(`/${link.kind}/${link.id}`) : undefined}
                      label={e.title}
                      style={[styles.row, { gap: 12, padding: 12 }]}
                    >
                      <IconTile icon={LOG_ICONS[e.kind]} tone="navy" size={42} round={false} />
                      <View style={{ flex: 1 }}>
                        <T v="medium">{e.title}</T>
                        <T v="small" color="secondary">
                          {clockOf(e.at)} · {e.detail}
                        </T>
                        {e.amount ? <T v="small">{formatMoney(e.amount)}</T> : null}
                      </View>
                      {e.hasReceipt && link ? (
                        <IconButton
                          icon={FileText}
                          kind="muted"
                          size={42}
                          label={`Reçu PDF, ${e.title}`}
                          onPress={() => go(`/receipt/${link.kind}/${link.id}`)}
                        />
                      ) : null}
                    </Card>
                  );
                })}
            </Section>
          ));
        }}
      </Async>
    </Screen>
  );
}
