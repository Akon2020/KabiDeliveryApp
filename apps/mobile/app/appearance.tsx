import React from 'react';
import { View } from 'react-native';
import { Badge, Card, List, Radio, Row, Screen, Section, Segmented, T } from '@/components/ui';
import { useApp } from '@/lib/app';
import { darkTheme, lightTheme, type ThemeMode } from '@/lib/theme';

const MODES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'system', label: 'Système' },
];
const LANGUAGES = ['Lingala', 'Swahili', 'Anglais'];

function Preview({ mode }: { mode: ThemeMode }) {
  const t = mode === 'dark' ? darkTheme : lightTheme;
  const end = mode === 'system' ? darkTheme : t;
  return (
    <View style={{ height: 92, borderRadius: 14, overflow: 'hidden', flexDirection: 'row' }}>
      {[t, end].map((x, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: x.bg, padding: 8, gap: 6 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: x.text, width: '70%' }} />
          <View style={{ height: 26, borderRadius: 8, backgroundColor: x.surface }} />
          <View style={{ height: 14, borderRadius: 7, backgroundColor: x.primary }} />
        </View>
      ))}
    </View>
  );
}

export default function AppearanceScreen() {
  const { preferences, setPreferences } = useApp();
  return (
    <Screen title="Apparence et langue">
      <Section title="Thème">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {MODES.map((m) => (
            <Card
              key={m.value}
              selected={preferences.themeMode === m.value}
              onPress={() => setPreferences({ themeMode: m.value })}
              label={`Thème ${m.label}`}
              style={{ flex: 1, padding: 10, gap: 8 }}
            >
              <Preview mode={m.value} />
              <T v="small" center>
                {m.label}
              </T>
            </Card>
          ))}
        </View>
      </Section>
      <Section title="Taille du texte">
        <Segmented
          value={preferences.textScale}
          onChange={(textScale) => setPreferences({ textScale })}
          options={[
            { value: 0.92, label: 'Petite' },
            { value: 1, label: 'Normale' },
            { value: 1.15, label: 'Grande' },
          ]}
        />
      </Section>
      <Section title="Langue">
        <List>
          <Row title="Français" right={<Radio selected />} />
          {LANGUAGES.map((l) => (
            <Row key={l} title={l} right={<Badge label="Bientôt disponible" />} />
          ))}
        </List>
      </Section>
    </Screen>
  );
}
