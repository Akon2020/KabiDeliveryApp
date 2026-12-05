import React from 'react';
import { View } from 'react-native';
import { T } from '@/components/ui';
import { TERMS_PLACEHOLDER_PATTERN } from '@/domain';
import { useTheme } from '@/lib/theme';

/** Texte juridique tel quel. Les champs entre crochets sont signalés comme non complétés. */
export function TermsText({ paragraphs }: { paragraphs: readonly string[] }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {paragraphs.map((p) => {
        const missing = p.match(TERMS_PLACEHOLDER_PATTERN) ?? [];
        return (
          <T key={p} v="small">
            {p.split(TERMS_PLACEHOLDER_PATTERN).map((part, i) => (
              <React.Fragment key={i}>
                {part}
                {missing[i] ? (
                  <T
                    v="small"
                    style={{
                      backgroundColor: theme.tones.warning.bg,
                      color: theme.tones.warning.fg,
                    }}
                  >
                    {missing[i]} (À compléter)
                  </T>
                ) : null}
              </React.Fragment>
            ))}
          </T>
        );
      })}
    </View>
  );
}
