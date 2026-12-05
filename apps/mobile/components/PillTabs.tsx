import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomFade, styles, T } from '@/components/ui';
import { useTheme } from '@/lib/theme';

export interface TabItem {
  name: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

/** Barre d'onglets flottante commune aux espaces client et partenaire. */
export function PillTabs({ state, navigation, items }: BottomTabBarProps & { items: TabItem[] }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' }}
    >
      <BottomFade />
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          gap: 8,
          padding: 7,
          borderRadius: 36,
          marginBottom: Math.max(insets.bottom, 14) + 8,
          backgroundColor: theme.surface,
          shadowColor: '#0B1B3F',
          shadowOpacity: 0.16,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
          elevation: 10,
        }}
      >
        {items.map(({ name, label, icon: Icon, badge }) => {
          const selected = name === current;
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={badge ? `${label}, ${badge}` : label}
              accessibilityState={{ selected }}
              onPress={() => navigation.navigate(name)}
              style={[
                styles.center,
                { width: 52, height: 52, borderRadius: 26 },
                selected && { backgroundColor: theme.primary },
              ]}
            >
              <Icon size={21} color={selected ? theme.onPrimary : theme.text} />
              {badge ? (
                <View
                  style={[
                    styles.center,
                    {
                      position: 'absolute',
                      top: 5,
                      right: 3,
                      minWidth: 18,
                      height: 18,
                      borderRadius: 9,
                    },
                    { backgroundColor: theme.accent, paddingHorizontal: 4 },
                  ]}
                >
                  <T v="tiny" color="white" style={{ fontSize: 10, lineHeight: 14 }}>
                    {badge}
                  </T>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
