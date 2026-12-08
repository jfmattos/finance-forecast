import { Colors, RangeColors, type Theme } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { EntryType } from '@/lib/types';
import { TypeColors } from '@/constants/theme';
import { useSettings } from '@/store/settings';

/** The light or dark palette, following the Appearance setting (Auto follows the phone) */
export function useTheme(): Theme {
  const system = useColorScheme();
  const { appearance } = useSettings();
  const scheme = appearance === 'auto' ? (system === 'dark' ? 'dark' : 'light') : appearance;
  return { ...Colors[scheme], scheme };
}

/** Index of the range a balance falls in: 0 = top (dark green) … 4 = bottom (dark red) */
export function rangeIndex(balance: number, limits: readonly number[]) {
  const i = limits.findIndex((limit) => balance >= limit);
  return i === -1 ? limits.length : i;
}

/** [background, text] for a balance */
export function useRangeColor() {
  const theme = useTheme();
  const { limits } = useSettings();
  return (balance: number) => RangeColors[theme.scheme][rangeIndex(balance, limits)] as readonly [string, string];
}

export function typeColors(type: EntryType, scheme: 'light' | 'dark') {
  const [soft, strong] = TypeColors[type][scheme];
  return { soft, strong, label: TypeColors[type].label, letter: TypeColors[type].letter };
}
