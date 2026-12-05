import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Star,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import React, { useContext, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppError } from '@/data';
import { formatMoney, type Money, type Tone } from '@/domain';
import { back, useApp } from '@/lib/app';
import { font, ThemeContext, useTheme } from '@/lib/theme';

/* Texte */

const VARIANTS = {
  display: { fontSize: 25, lineHeight: 32, fontFamily: font.semibold, letterSpacing: -0.4 },
  title: { fontSize: 22, lineHeight: 29, fontFamily: font.semibold },
  heading: { fontSize: 17, lineHeight: 24, fontFamily: font.semibold },
  strong: { fontSize: 15, lineHeight: 21, fontFamily: font.semibold },
  body: { fontSize: 14, lineHeight: 21, fontFamily: font.regular },
  medium: { fontSize: 14, lineHeight: 20, fontFamily: font.medium },
  small: { fontSize: 12.5, lineHeight: 18, fontFamily: font.regular },
  tiny: { fontSize: 11, lineHeight: 16, fontFamily: font.regular },
} satisfies Record<string, TextStyle>;

export type TextColor = 'text' | 'secondary' | 'link' | 'danger' | 'white' | 'star' | 'primary';

export function T({
  v = 'body',
  color = 'text',
  center,
  style,
  ...props
}: TextProps & { v?: keyof typeof VARIANTS; color?: TextColor; center?: boolean }) {
  const { theme, textScale } = useContext(ThemeContext);
  const base = VARIANTS[v];
  const colors: Record<TextColor, string> = {
    text: theme.text,
    secondary: theme.textSecondary,
    link: theme.link,
    danger: theme.danger,
    white: '#FFFFFF',
    star: theme.star,
    primary: theme.dark ? '#A9BFFF' : theme.primary,
  };
  return (
    <Text
      {...props}
      style={[
        base,
        {
          color: colors[color],
          fontSize: base.fontSize * textScale,
          lineHeight: base.lineHeight * textScale,
        },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

/* Écran */

interface ScreenProps {
  title?: string;
  right?: React.ReactNode;
  /** Remplace l'en-tête standard (par exemple une barre de recherche). */
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  /** Écran d'onglet : pas de retour, marge pour la barre flottante. */
  tab?: boolean;
  noBack?: boolean;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
}

export function Screen(props: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { tab, footer, scroll = true } = props;
  const content: StyleProp<ViewStyle> = [
    styles.content,
    { paddingBottom: tab ? insets.bottom + 110 : 24, flexGrow: 1 },
    props.contentStyle,
  ];
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.frame, { paddingTop: insets.top + 10 }]}>
        {props.header ??
          (props.title || !props.noBack ? (
            <Header title={props.title} right={props.right} tab={tab} noBack={props.noBack} />
          ) : null)}
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              props.onRefresh ? (
                <RefreshControl refreshing={!!props.refreshing} onRefresh={props.onRefresh} />
              ) : undefined
            }
          >
            {props.children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, content]}>{props.children}</View>
        )}
        {footer ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
            {footer}
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

export function Header({
  title,
  right,
  tab,
  noBack,
}: {
  title?: string;
  right?: React.ReactNode;
  tab?: boolean;
  noBack?: boolean;
}) {
  if (tab) {
    return (
      <View style={[styles.header, { justifyContent: 'space-between' }]}>
        <T v="display" accessibilityRole="header">
          {title}
        </T>
        {right}
      </View>
    );
  }
  return (
    <View style={styles.header}>
      {noBack ? <View style={{ width: 44 }} /> : <BackButton />}
      <T v="heading" center style={{ flex: 1 }} accessibilityRole="header">
        {title}
      </T>
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export const BackButton = ({ onPress }: { onPress?: () => void }) => (
  <IconButton icon={ChevronLeft} label="Retour" onPress={onPress ?? (() => back())} />
);

/* Boutons */

type ButtonKind = 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost';

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon: Icon,
  loading,
  disabled,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: ButtonKind;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const looks: Record<ButtonKind, { bg: string; fg: string; border?: string }> = {
    primary: { bg: theme.primary, fg: theme.onPrimary },
    accent: { bg: theme.accent, fg: theme.onAccent },
    secondary: { bg: theme.surface, fg: theme.text, border: theme.border },
    danger: { bg: theme.surface, fg: theme.danger, border: theme.tones.danger.bg },
    ghost: { bg: 'transparent', fg: theme.link },
  };
  const look = looks[kind];
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: look.bg },
        look.border ? { borderWidth: 1, borderColor: look.border } : null,
        { opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} />
      ) : (
        <>
          {Icon ? <Icon size={small ? 15 : 18} color={look.fg} /> : null}
          <T v={small ? 'medium' : 'strong'} center numberOfLines={2} style={{ color: look.fg }}>
            {title}
          </T>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onPress,
  kind = 'surface',
  badge,
  size = 44,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  kind?: 'surface' | 'primary' | 'muted' | 'glass';
  badge?: boolean;
  size?: number;
}) {
  const theme = useTheme();
  const look = {
    surface: [theme.surface, theme.text],
    muted: [theme.muted, theme.text],
    primary: [theme.primary, theme.onPrimary],
    glass: ['rgba(255,255,255,0.2)', '#FFFFFF'],
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: look[0],
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Icon size={size * 0.43} color={look[1]} />
      {badge ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

/* Surfaces */

export function Card({
  children,
  style,
  onPress,
  selected,
  label,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  selected?: boolean;
  label?: string;
}) {
  const theme = useTheme();
  const base: StyleProp<ViewStyle> = [
    styles.card,
    { backgroundColor: theme.surface },
    selected !== undefined && {
      borderWidth: 2,
      borderColor: selected ? (theme.dark ? '#7C97F5' : theme.primary) : 'transparent',
    },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}
    >
      {children}
    </Pressable>
  );
}

export const Divider = () => (
  <View style={{ height: 1, backgroundColor: useTheme().dark ? '#24326A' : '#EEF1F5' }} />
);

export function Section({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <T v="small" color="secondary" style={styles.sectionLabel} accessibilityRole="header">
          {title}
        </T>
        {action ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={onAction}>
            <T v="small" color="link" style={{ fontFamily: font.medium }}>
              {action}
            </T>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function IconTile({
  icon: Icon,
  tone = 'brand',
  size = 42,
  round = true,
}: {
  icon: LucideIcon;
  tone?: Tone | 'navy';
  size?: number;
  round?: boolean;
}) {
  const theme = useTheme();
  const look =
    tone === 'navy'
      ? theme.dark
        ? { fg: '#A9BFFF', bg: '#1E2F70' }
        : { fg: theme.primary, bg: '#EDF0FA' }
      : theme.tones[tone];
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: round ? size / 2 : size * 0.3 },
        { backgroundColor: look.bg },
      ]}
    >
      <Icon size={size * 0.45} color={look.fg} />
    </View>
  );
}

/** Ligne de liste, cliquable si onPress est fourni. */
export function Row({
  icon,
  tone,
  title,
  subtitle,
  right,
  onPress,
  danger,
  roundIcon = true,
}: {
  icon?: LucideIcon;
  tone?: Tone | 'navy';
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
  roundIcon?: boolean;
}) {
  const theme = useTheme();
  const body = (
    <>
      {icon ? <IconTile icon={icon} tone={danger ? 'danger' : tone} round={roundIcon} /> : null}
      <View style={{ flex: 1 }}>
        <T v="medium" color={danger ? 'danger' : 'text'}>
          {title}
        </T>
        {subtitle ? (
          <T v="small" color="secondary">
            {subtitle}
          </T>
        ) : null}
      </View>
      {right ?? (onPress ? <ChevronRight size={17} color={theme.placeholder} /> : null)}
    </>
  );
  if (!onPress) return <View style={styles.listRow}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.6 }]}
    >
      {body}
    </Pressable>
  );
}

/** Carte contenant des lignes séparées par un filet. */
export function List({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <Card style={[{ paddingVertical: 4 }, style]}>
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <Divider /> : null}
          {child}
        </View>
      ))}
    </Card>
  );
}

export function KeyValue({
  label,
  value,
  strong,
}: {
  label: string;
  value: string | Money;
  strong?: boolean;
}) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between', gap: 12, paddingVertical: 4 }]}>
      <T
        v={strong ? 'strong' : 'small'}
        color={strong ? 'text' : 'secondary'}
        style={{ flexShrink: 1 }}
      >
        {label}
      </T>
      <T v={strong ? 'strong' : 'small'} style={{ textAlign: 'right', flexShrink: 1 }}>
        {typeof value === 'string' ? value : formatMoney(value)}
      </T>
    </View>
  );
}

/* Sélection */

export function Chip({
  label,
  selected,
  onPress,
  disabled,
  outline,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  /** Sélection par contour plutôt que par remplissage. */
  outline?: boolean;
}) {
  const theme = useTheme();
  const filled = selected && !outline;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: filled ? theme.primary : theme.surface,
          borderColor: selected ? (theme.dark ? '#7C97F5' : theme.primary) : theme.border,
          borderWidth: selected && outline ? 2 : 1,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <T
        v="small"
        style={{ fontFamily: font.medium, color: filled ? theme.onPrimary : theme.text }}
      >
        {label}
      </T>
    </Pressable>
  );
}

export function Chips<V extends string | number>({
  options,
  value,
  onChange,
  scroll,
  outline,
}: {
  options: { value: V; label: string; disabled?: boolean }[];
  value: V | undefined;
  onChange: (value: V) => void;
  scroll?: boolean;
  outline?: boolean;
}) {
  const chips = options.map((o) => (
    <Chip
      key={String(o.value)}
      label={o.label}
      disabled={o.disabled}
      outline={outline}
      selected={o.value === value}
      onPress={() => onChange(o.value)}
    />
  ));
  if (!scroll) return <View style={styles.wrap}>{chips}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20, flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
    >
      {chips}
    </ScrollView>
  );
}

export function Segmented<V extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[styles.segmented, { backgroundColor: theme.dark ? theme.muted : '#E3E7EE' }]}
      accessibilityRole="tablist"
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[
              styles.segment,
              selected && { backgroundColor: theme.dark ? theme.surface : '#FFFFFF' },
            ]}
          >
            <T v="medium" color={selected ? 'text' : 'secondary'}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({
  value,
  onChange,
  label,
  disabled,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      hitSlop={8}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[
        styles.toggle,
        { backgroundColor: value ? theme.accent : theme.dark ? '#2A3970' : '#D5DCE5' },
        { alignItems: value ? 'flex-end' : 'flex-start', opacity: disabled ? 0.5 : 1 },
      ]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

export function Radio({ selected }: { selected: boolean }) {
  const theme = useTheme();
  const color = theme.dark ? '#7C97F5' : theme.primary;
  return (
    <View
      style={[
        styles.center,
        styles.radio,
        { borderColor: selected ? color : theme.placeholder, borderWidth: selected ? 7 : 2 },
      ]}
    />
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: React.ReactNode;
  label?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[styles.row, { gap: 12, alignItems: 'flex-start', paddingVertical: 6 }]}
    >
      <View
        style={[
          styles.center,
          styles.checkbox,
          {
            backgroundColor: checked ? theme.primary : theme.surface,
            borderColor: checked ? theme.primary : theme.placeholder,
          },
        ]}
      >
        {checked ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        {typeof children === 'string' ? <T v="small">{children}</T> : children}
      </View>
    </Pressable>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.row, styles.stepper, { backgroundColor: theme.muted }]}>
      <IconButton
        icon={Minus}
        size={34}
        label={`Diminuer ${label}`}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <T v="strong" center style={{ minWidth: 26 }}>
        {value}
      </T>
      <IconButton
        icon={Plus}
        size={34}
        kind="primary"
        label={`Augmenter ${label}`}
        onPress={() => onChange(Math.min(max, value + 1))}
      />
    </View>
  );
}

/* Saisie */

export function Field({
  label,
  icon: Icon,
  error,
  hint,
  right,
  style,
  ...input
}: Omit<TextInputProps, 'style'> & {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme, textScale } = useContext(ThemeContext);
  const [focused, setFocused] = useState(false);
  const border = error
    ? theme.danger
    : focused
      ? theme.dark
        ? '#7C97F5'
        : theme.primary
      : theme.border;
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <T v="small" style={{ fontFamily: font.medium }}>
          {label}
        </T>
      ) : null}
      <View
        style={[
          styles.field,
          {
            backgroundColor: theme.surface,
            borderColor: border,
            borderWidth: focused || error ? 2 : 1,
          },
          input.multiline && { alignItems: 'flex-start', minHeight: 100, paddingVertical: 12 },
        ]}
      >
        {Icon ? <Icon size={17} color={theme.placeholder} /> : null}
        <TextInput
          accessibilityLabel={label ?? input.placeholder}
          placeholderTextColor={theme.placeholder}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[
            styles.input,
            { color: theme.text, fontSize: 14.5 * textScale },
            input.multiline && { textAlignVertical: 'top', minHeight: 76 },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as unknown as TextStyle),
          ]}
        />
        {right}
      </View>
      {error || hint ? (
        <T v="tiny" color={error ? 'danger' : 'secondary'} accessibilityLiveRegion="polite">
          {error ?? hint}
        </T>
      ) : null}
    </View>
  );
}

/** Code à chiffres, saisi avec le clavier de l'appareil. */
export function CodeInput({
  value,
  onChange,
  length = 4,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  label: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      {Array.from({ length }, (_, i) => (
        <View
          key={i}
          style={[
            styles.center,
            styles.codeBox,
            {
              backgroundColor: theme.surface,
              borderColor:
                i === value.length ? (theme.dark ? '#7C97F5' : theme.primary) : theme.border,
              borderWidth: i === value.length ? 2 : 1,
            },
          ]}
        >
          <T v="title">{value[i] ?? ''}</T>
        </View>
      ))}
      <TextInput
        accessibilityLabel={label}
        autoFocus
        caretHidden
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        maxLength={length}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, ''))}
        style={[StyleSheet.absoluteFill, { opacity: 0.01 }]}
      />
    </View>
  );
}

export function Keypad({
  onDigit,
  onDelete,
}: {
  onDigit: (d: string) => void;
  onDelete: () => void;
}) {
  const theme = useTheme();
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  return (
    <View style={styles.keypad}>
      {keys.map((key, i) =>
        key === '' ? (
          <View key={i} style={styles.key} />
        ) : (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={key === 'del' ? 'Effacer' : key}
            onPress={() => (key === 'del' ? onDelete() : onDigit(key))}
            style={({ pressed }) => [
              styles.key,
              styles.center,
              key !== 'del' && { backgroundColor: theme.surface },
              pressed && { opacity: 0.6 },
            ]}
          >
            {key === 'del' ? <ArrowLeft size={20} color={theme.text} /> : <T v="title">{key}</T>}
          </Pressable>
        ),
      )}
    </View>
  );
}

/* Retours visuels */

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const look = useTheme().tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: look.bg }]}>
      <T v="tiny" style={{ fontFamily: font.semibold, color: look.fg }}>
        {label}
      </T>
    </View>
  );
}

export function Notice({
  icon: Icon,
  tone = 'brand',
  children,
}: {
  icon?: LucideIcon;
  tone?: Tone | 'navy';
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const look =
    tone === 'navy'
      ? { fg: theme.dark ? '#C9D5FF' : theme.primary, bg: theme.dark ? '#1A2960' : '#EDF0FA' }
      : theme.tones[tone];
  return (
    <View style={[styles.notice, { backgroundColor: look.bg }]}>
      {Icon ? <Icon size={17} color={look.fg} style={{ marginTop: 1 }} /> : null}
      <T v="small" style={{ flex: 1, color: look.fg }}>
        {children}
      </T>
    </View>
  );
}

export function Avatar({ name, size = 46, tone }: { name: string; size?: number; tone?: 'solid' }) {
  const theme = useTheme();
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: tone === 'solid' ? '#258675' : theme.tones.brand.bg },
      ]}
    >
      <T
        v="strong"
        style={{
          fontSize: size * 0.33,
          lineHeight: size * 0.46,
          color: tone === 'solid' ? '#FFF' : theme.tones.brand.fg,
        }}
      >
        {initials}
      </T>
    </View>
  );
}

export function Stars({
  value,
  onChange,
  size = 32,
}: {
  value: number;
  onChange?: (value: 1 | 2 | 3 | 4 | 5) => void;
  size?: number;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: size / 2.2 }}>
      {([1, 2, 3, 4, 5] as const).map((n) => (
        <Pressable
          key={n}
          disabled={!onChange}
          accessibilityRole="button"
          accessibilityLabel={`${n} sur 5`}
          accessibilityState={{ selected: n <= value }}
          hitSlop={6}
          onPress={() => onChange?.(n)}
        >
          <Star
            size={size}
            color={n <= value ? theme.star : theme.border}
            fill={n <= value ? theme.star : theme.border}
          />
        </Pressable>
      ))}
    </View>
  );
}

/** Message plein écran : succès, échec, vide, hors connexion. */
export function Hero({
  icon: Icon,
  tone = 'brand',
  title,
  text,
  action,
  onAction,
  size = 112,
}: {
  icon: LucideIcon;
  tone?: Tone | 'navy';
  title: string;
  text?: React.ReactNode;
  action?: string;
  onAction?: () => void;
  size?: number;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 36, paddingHorizontal: 16 }}>
      <IconTile icon={Icon} tone={tone} size={size} />
      <T v="title" center style={{ marginTop: 8 }}>
        {title}
      </T>
      {text ? (
        <T color="secondary" center>
          {text}
        </T>
      ) : null}
      {action && onAction ? (
        <Button title={action} onPress={onAction} style={{ alignSelf: 'stretch', marginTop: 6 }} />
      ) : null}
    </View>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Chargement en cours">
      {Array.from({ length: rows }, (_, i) => (
        <View
          key={i}
          style={{ height: 84, borderRadius: 22, backgroundColor: theme.surface, opacity: 0.6 }}
        />
      ))}
    </View>
  );
}

interface AsyncLike<T> {
  data: T | undefined;
  error: AppError | null;
  isLoading: boolean;
  refetch: () => unknown;
}

/** États obligatoires : chargement, erreur, vide, contenu. */
export function Async<T>({
  query,
  empty,
  children,
  rows,
}: {
  query: AsyncLike<T>;
  empty?: React.ReactNode;
  children: (data: T) => React.ReactNode;
  rows?: number;
}) {
  if (query.data === undefined) {
    if (query.error) {
      const offline = query.error.code === 'network_error';
      return (
        <Hero
          icon={offline ? WifiOff : X}
          tone={offline ? 'navy' : 'danger'}
          title={offline ? 'Pas de connexion' : 'Impossible de charger'}
          text={
            offline
              ? 'Vos commandes en cours restent enregistrées. Kabi se met à jour dès que le réseau revient.'
              : query.error.message
          }
          action="Réessayer"
          onAction={() => void query.refetch()}
        />
      );
    }
    return <Skeleton rows={rows} />;
  }
  if (empty && Array.isArray(query.data) && query.data.length === 0) return <>{empty}</>;
  return <>{children(query.data)}</>;
}

export function Timeline({
  steps,
}: {
  steps: { title: string; detail?: string; right?: string; state: 'done' | 'current' | 'todo' }[];
}) {
  const theme = useTheme();
  return (
    <View>
      {steps.map((s, i) => {
        const color =
          s.state === 'done' ? theme.accent : s.state === 'current' ? '#4A67D6' : theme.border;
        return (
          <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center', width: 16 }}>
              <View
                style={{
                  width: 15,
                  height: 15,
                  marginTop: 3,
                  borderRadius: 8,
                  borderColor: color,
                  borderWidth: s.state === 'current' ? 4 : 2,
                  backgroundColor: s.state === 'done' ? color : 'transparent',
                }}
              />
              {i < steps.length - 1 ? (
                <View style={{ flex: 1, width: 2, minHeight: 14, backgroundColor: color }} />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 12 }}>
              <View style={[styles.row, { justifyContent: 'space-between', gap: 8 }]}>
                <T
                  v="small"
                  color={
                    s.state === 'todo' ? 'secondary' : s.state === 'current' ? 'primary' : 'text'
                  }
                  style={{ flex: 1, fontFamily: font.medium }}
                >
                  {s.title}
                </T>
                {s.right ? (
                  <T v="small" color="secondary">
                    {s.right}
                  </T>
                ) : null}
              </View>
              {s.detail ? (
                <T v="small" color="secondary">
                  {s.detail}
                </T>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function Steps({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label: string;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 8 }} accessibilityLabel={`Étape ${current} sur ${total}`}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 5,
              borderRadius: 3,
              backgroundColor: i < current ? theme.primary : theme.border,
            }}
          />
        ))}
      </View>
      <T v="small" color="secondary">
        Étape {current} sur {total} · {label}
      </T>
    </View>
  );
}

/** Dégradé derrière la barre d'onglets flottante. */
export function BottomFade() {
  const { bg } = useTheme();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[`${bg}00`, bg]}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 }}
    />
  );
}

export function ToastHost() {
  const { toast } = useApp();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="assertive"
      style={[styles.toast, { top: insets.top + 12 }]}
    >
      <T v="medium" color="white" center>
        {toast}
      </T>
    </View>
  );
}

export const styles = StyleSheet.create({
  frame: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 6, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
    minHeight: 56,
  },
  footer: { paddingHorizontal: 20, paddingTop: 10, gap: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  buttonSmall: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16 },
  card: { borderRadius: 22, padding: 16 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 12,
    minHeight: 56,
  },
  sectionLabel: { fontFamily: font.medium, textTransform: 'uppercase', letterSpacing: 0.4 },
  chip: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: { flexDirection: 'row', borderRadius: 26, padding: 4 },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: { width: 52, height: 32, borderRadius: 16, padding: 3, justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF' },
  radio: { width: 22, height: 22, borderRadius: 11 },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2 },
  stepper: { borderRadius: 22, padding: 4, gap: 2 },
  field: {
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, minWidth: 0, fontFamily: font.regular, paddingVertical: 8 },
  codeBox: { flex: 1, height: 74, borderRadius: 20, maxWidth: 84 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  key: { width: '29%', height: 60, borderRadius: 30 },
  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 18, padding: 14 },
  dot: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#DC2626',
  },
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    maxWidth: 600,
    alignSelf: 'center',
    backgroundColor: '#0B1B3F',
    borderColor: '#2A3970',
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    zIndex: 100,
  },
});
