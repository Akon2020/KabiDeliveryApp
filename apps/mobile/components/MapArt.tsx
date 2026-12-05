import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { BackButton, styles, T } from '@/components/ui';
import { useTheme } from '@/lib/theme';

/**
 * Plan illustratif : aucune clé de cartographie n'est configurée.
 * Le fournisseur de cartes sera choisi avec le backend.
 */
export function MapArt({
  height = 320,
  route = true,
  radar,
}: {
  height?: number;
  route?: boolean;
  radar?: boolean;
}) {
  const t = useTheme();
  const line = t.dark ? '#A9BFFF' : t.primary;
  const blocks = [
    [15, 12, 92, 52],
    [122, 12, 92, 52],
    [15, 90, 92, 62],
    [122, 90, 92, 62],
    [15, 178, 62, 62],
    [92, 178, 122, 62],
    [15, 266, 92, 60],
    [122, 266, 60, 60],
    [196, 266, 40, 60],
  ] as const;
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 390 320"
      preserveAspectRatio="xMidYMid slice"
      accessibilityLabel="Plan illustratif du trajet"
    >
      <Rect width="390" height="320" fill={t.mapLand} />
      {blocks.map(([x, y, w, h]) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={7} fill={t.mapBlock} />
      ))}
      <Path d="M245 0 C250 60 300 90 296 160 C292 220 320 270 390 290 L390 0 Z" fill={t.mapWater} />
      <G stroke={t.mapRoad} strokeWidth={8} strokeLinecap="round">
        <Path d="M0 77 H268 M0 165 H282 M0 253 H300 M114 0 V320 M222 20 V320" />
      </G>
      {route ? (
        <G>
          <Path
            d="M70 250 V165 H222 V77 H170 V44"
            stroke={line}
            strokeWidth={5}
            fill="none"
            strokeLinejoin="round"
          />
          <Circle cx={70} cy={250} r={10} fill="#FFFFFF" stroke={line} strokeWidth={5} />
          <Path d="M170 62 C150 36 152 18 170 18 C188 18 190 36 170 62 Z" fill={t.accent} />
          <Circle cx={170} cy={34} r={6} fill="#FFFFFF" />
        </G>
      ) : (
        <G>
          <Path d="M195 180 C168 140 170 112 195 112 C220 112 222 140 195 180 Z" fill={line} />
          <Circle cx={195} cy={138} r={9} fill="#FFFFFF" />
        </G>
      )}
      {radar ? (
        <G fill={line}>
          <Circle cx={195} cy={165} r={95} opacity={0.1} />
          <Circle cx={195} cy={165} r={64} opacity={0.14} />
          <Circle cx={195} cy={165} r={32} />
        </G>
      ) : null}
    </Svg>
  );
}

/** Écran avec plan en haut et panneau arrondi. */
export function MapScreen({
  pill,
  right,
  children,
  footer,
  height = 330,
  route,
  radar,
}: {
  pill?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  height?: number;
  route?: boolean;
  radar?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <MapArt height={height} route={route} radar={radar} />
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            marginTop: -30,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            backgroundColor: theme.bg,
            padding: 20,
            gap: 14,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: theme.border,
            }}
          />
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View
          style={[
            styles.footer,
            styles.frame,
            { flex: 0, paddingBottom: Math.max(insets.bottom, 12) + 6 },
          ]}
        >
          {footer}
        </View>
      ) : null}
      <View
        style={[
          styles.row,
          { position: 'absolute', top: insets.top + 10, left: 20, right: 20, gap: 10 },
        ]}
        pointerEvents="box-none"
      >
        <BackButton />
        <View style={{ flex: 1, alignItems: 'center' }} pointerEvents="none">
          {pill ? (
            <View
              style={{
                backgroundColor: theme.surface,
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 10,
              }}
            >
              <T v="small" style={{ fontWeight: '600' }}>
                {pill}
              </T>
            </View>
          ) : null}
        </View>
        {right ?? <View style={{ width: 44 }} />}
      </View>
    </View>
  );
}
