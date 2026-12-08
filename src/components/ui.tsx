import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text as RNText,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { Radius, Spacing, type Theme } from '@/constants/theme';
import { typeColors, useTheme } from '@/hooks/use-theme';
import type { EntryType } from '@/lib/types';

// ---------- Text

const textStyles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  heading: { fontSize: 17, fontWeight: '800' },
  body: { fontSize: 15, fontWeight: '600' },
  bodyBold: { fontSize: 15, fontWeight: '700' },
  small: { fontSize: 12, fontWeight: '600' },
  smallBold: { fontSize: 12, fontWeight: '700' },
  section: { fontSize: 13, fontWeight: '700' },
  big: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  value: { fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  amount: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
});

type TextProps = RNTextProps & {
  variant?: keyof typeof textStyles;
  color?: keyof Omit<Theme, 'scheme'> | (string & {});
};

export function Text({ variant = 'body', color = 'text', style, ...rest }: TextProps) {
  const theme = useTheme();
  const resolved = color in theme ? (theme[color as keyof Theme] as string) : color;
  return <RNText style={[{ color: resolved }, textStyles[variant], style]} {...rest} />;
}

// ---------- Icons: SF Symbols on iOS, Material Symbols on Android and web

const ICONS = {
  back: ['chevron.left', 'chevron_left'],
  forward: ['chevron.right', 'chevron_right'],
  add: ['plus', 'add'],
  remove: ['minus', 'remove'],
  close: ['xmark', 'close'],
  calendar: ['calendar', 'calendar_month'],
  list: ['list.bullet', 'format_list_bulleted'],
  chart: ['chart.bar', 'bar_chart'],
  person: ['person.crop.circle', 'account_circle'],
  home: ['house', 'home'],
  cup: ['cup.and.saucer', 'local_cafe'],
  savings: ['banknote', 'savings'],
  tag: ['tag', 'sell'],
  money: ['dollarsign.circle', 'payments'],
  palette: ['paintpalette', 'palette'],
  sun: ['circle.lefthalf.filled', 'contrast'],
  cloud: ['icloud', 'cloud_sync'],
  trash: ['trash', 'delete'],
  pencil: ['pencil', 'edit'],
  down: ['chart.line.downtrend.xyaxis', 'trending_down'],
  up: ['chart.line.uptrend.xyaxis', 'trending_up'],
  check: ['checkmark', 'check'],
  repeat: ['arrow.clockwise', 'autorenew'],
  search: ['magnifyingglass', 'search'],
  expand: ['chevron.down', 'expand_more'],
} as const;

export type IconName = keyof typeof ICONS;

/** Icons drawn by hand, as in the design: SF Symbols has no piggy bank */
function PiggyBank({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z" />
      <Path d="M2 9v1c0 1.1.9 2 2 2h1" />
      <Path d="M16 11h.01" />
    </Svg>
  );
}

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  if (name === 'savings') return <PiggyBank size={size} color={color} />;
  const [ios, material] = ICONS[name];
  return <SymbolView name={{ ios, android: material, web: material }} size={size} tintColor={color} />;
}

// ---------- Surfaces

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.card }, style]}>{children}</View>;
}

export function Divider() {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth * 2, backgroundColor: theme.subtle }} />;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text variant="section" color="textSecondary" style={styles.sectionTitle}>
      {children}
    </Text>
  );
}

// ---------- Entry type chip

export function TypeChip({
  type,
  size = 34,
  dashed,
}: {
  type: EntryType;
  size?: number;
  /** The daily cost forecast is drawn with a dashed border */
  dashed?: boolean;
}) {
  const theme = useTheme();
  const c = typeColors(type, theme.scheme);
  return (
    <View
      style={[
        styles.chip,
        { width: size, height: size, borderRadius: size * 0.32, backgroundColor: dashed ? theme.card : c.soft },
        dashed && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.strong },
      ]}>
      <RNText style={{ color: c.strong, fontWeight: '800', fontSize: size * 0.36 }}>{c.letter}</RNText>
    </View>
  );
}

export function IconChip({ name, soft, strong, size = 36 }: { name: IconName; soft: string; strong: string; size?: number }) {
  return (
    <View style={[styles.chip, { width: size, height: size, borderRadius: size * 0.31, backgroundColor: soft }]}>
      <Icon name={name} size={size * 0.52} color={strong} />
    </View>
  );
}

// ---------- Buttons

export function PressableRow({ style, ...rest }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  return <Pressable style={({ pressed }) => [style, pressed && { opacity: 0.6 }]} {...rest} />;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'dashed';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const bg = { primary: theme.accent, secondary: theme.element, danger: theme.card, dashed: 'transparent' }[kind];
  const fg = { primary: theme.onAccent, secondary: theme.text, danger: theme.negative, dashed: theme.accent }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        kind === 'dashed' && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.accent },
        kind === 'danger' && { borderWidth: 1.5, borderColor: theme.border },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.75 },
        style,
      ]}>
      {icon && <Icon name={icon} size={18} color={fg} />}
      <RNText style={{ color: fg, fontWeight: '800', fontSize: 15 }}>{label}</RNText>
    </Pressable>
  );
}

export function RoundButton({
  icon,
  label,
  onPress,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.round, { backgroundColor: theme.element }, pressed && { opacity: 0.6 }, style]}>
      <Icon name={icon} size={16} color={theme.text} />
    </Pressable>
  );
}

// ---------- Segmented control

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: theme.element }, style]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityState={{ selected: on }}
            style={[styles.segment, on && { backgroundColor: theme.card }]}>
            <RNText style={{ fontSize: 13, fontWeight: on ? '700' : '600', color: on ? theme.text : theme.textSecondary }}>
              {o.label}
            </RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

const styles = StyleSheet.create({
  card: { borderRadius: Radius.large, overflow: 'hidden' },
  sectionTitle: { marginLeft: Spacing.one, marginBottom: 6 },
  chip: { alignItems: 'center', justifyContent: 'center' },
  button: {
    height: 50,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  round: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmented: { flexDirection: 'row', padding: 3, borderRadius: Radius.medium },
  segment: { paddingHorizontal: 12, height: 30, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
});
