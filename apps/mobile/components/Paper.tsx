import { Image } from 'expo-image';
import React from 'react';
import { View } from 'react-native';
import { Badge, Card, Divider, KeyValue, T } from '@/components/ui';
import { LEGAL_LINE, type DocumentModel } from '@/lib/pdf';
import { useTheme } from '@/lib/theme';

/** Aperçu à l'écran du document qui sera exporté en PDF. */
export function Paper({ doc }: { doc: DocumentModel }) {
  const theme = useTheme();
  const rows = (items: [string, string][], strong?: boolean) =>
    items.map(([label, value], i) => (
      <KeyValue key={`${i}-${label}`} label={label} value={value} strong={strong} />
    ));
  return (
    <Card style={{ gap: 12 }}>
      <Image
        source={require('@/assets/images/logo.png')}
        tintColor={theme.dark ? '#FFFFFF' : undefined}
        style={{ width: 90, height: 48 }}
        contentFit="contain"
        accessibilityLabel="Kabi Delivery"
      />
      <View>
        <T v="heading">{doc.title}</T>
        <T v="small" color="secondary">
          {doc.reference}
        </T>
      </View>
      <View>{rows(doc.fields)}</View>
      <Divider />
      <View>{rows(doc.lines)}</View>
      {doc.totals.length ? <Divider /> : null}
      <View>{rows(doc.totals, true)}</View>
      {doc.badge ? <Badge label={doc.badge} tone="success" /> : null}
      <T v="tiny" color="secondary">
        {LEGAL_LINE}
      </T>
    </Card>
  );
}
