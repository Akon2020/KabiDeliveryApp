import { FileText } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Card,
  KeyValue,
  List,
  Row,
  Screen,
  Section,
  Segmented,
  styles,
  T,
} from '@/components/ui';
import { formatMoney } from '@/domain';
import { go, useData, useUser } from '@/lib/app';
import { useTheme } from '@/lib/theme';

const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export default function EarningsScreen() {
  const theme = useTheme();
  const user = useUser();
  const [days, setDays] = useState(7);
  const query = useData(
    ['partner-stats', days],
    (s) => s.partnerSpace.stats(days),
    !!user.partnerId,
  );
  const [months] = useState(() =>
    Array.from({ length: 3 }, (_, i) => {
      const now = new Date();
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      return { id: date.toISOString().slice(0, 7), label: MONTH.format(date) };
    }),
  );
  return (
    <Screen tab title="Gains">
      <Segmented
        value={days}
        onChange={setDays}
        options={[
          { value: 1, label: 'Jour' },
          { value: 7, label: 'Semaine' },
          { value: 30, label: 'Mois' },
        ]}
      />
      <Async query={query}>
        {({ series, sales, orders }) => {
          const max = Math.max(1, ...series.map((d) => d.sales));
          return (
            <Card style={{ backgroundColor: theme.primary, gap: 12 }}>
              <T v="small" style={{ color: theme.onPrimary }}>
                Ventes encaissées, {orders} opération{orders > 1 ? 's' : ''}
              </T>
              <T v="display" style={{ color: theme.onPrimary }}>
                {formatMoney(sales)}
              </T>
              {series.length > 1 ? (
                <View
                  style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 }}
                  accessibilityLabel={`Graphique des ventes sur ${series.length} jours`}
                >
                  {series.map((d) => (
                    <View key={d.date} style={[styles.center, { flex: 1, gap: 4 }]}>
                      <View
                        style={{
                          width: '100%',
                          maxWidth: 26,
                          height: Math.max(4, (d.sales / max) * 92),
                          borderRadius: 6,
                          backgroundColor: theme.accent,
                        }}
                      />
                      {series.length <= 7 ? (
                        <T v="tiny" style={{ color: theme.onPrimary }}>
                          {WEEKDAY.format(new Date(d.date)).replace('.', '')}
                        </T>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}
            </Card>
          );
        }}
      </Async>
      <Card>
        <KeyValue label="Commission Kabi" value="À compléter" />
        <KeyValue label="Prochain versement" value="À compléter" />
      </Card>
      <Section title="Relevés mensuels">
        <List>
          {months.map((m) => (
            <Row
              key={m.id}
              icon={FileText}
              title={`Relevé de ${m.label}`}
              subtitle="Document PDF"
              onPress={() => go(`/statement/${m.id}`)}
            />
          ))}
        </List>
      </Section>
    </Screen>
  );
}
