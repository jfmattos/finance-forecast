import type { EntryType } from '@/lib/types';

/** Cool grays with a teal accent: direction C's layout with direction A's colors */
export const Colors = {
  light: {
    background: '#F4F5F7',
    card: '#FFFFFF',
    element: '#E6E8EC',
    subtle: '#F0F1F3',
    border: '#E6E8EC',
    text: '#16181D',
    textSecondary: '#5F6672',
    textMuted: '#8A909B',
    accent: '#0F7B6C',
    accentSoft: '#E1F2EF',
    accentText: '#0B5C51',
    onAccent: '#FFFFFF',
    negative: '#D64545',
    overlay: 'rgba(22, 24, 29, 0.45)',
  },
  dark: {
    background: '#0E1014',
    card: '#181B21',
    element: '#262A33',
    subtle: '#1F232B',
    border: '#262A33',
    text: '#F2F3F5',
    textSecondary: '#A3A9B4',
    textMuted: '#7A808C',
    accent: '#2BB3A0',
    accentSoft: '#12332F',
    accentText: '#7FD8CB',
    onAccent: '#0E1014',
    negative: '#F07070',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
};

export type Theme = typeof Colors.light & { scheme: 'light' | 'dark' };

/** Background and text of each balance range, from the top range (dark green) down */
export const RangeColors = {
  light: [
    ['#BFE5CC', '#0B4426'],
    ['#E3F4E8', '#1D5A35'],
    ['#FFF1BF', '#5E4500'],
    ['#FCE3E3', '#8A1F1F'],
    ['#F3B4B4', '#5C0E0E'],
  ],
  dark: [
    ['#1F5A38', '#D7F5E1'],
    ['#173826', '#B6E6C6'],
    ['#4A3B0C', '#FFE48A'],
    ['#4A1F22', '#FFC2C2'],
    ['#7A2224', '#FFE1E1'],
  ],
} as const;

type TypeStyle = { label: string; letter: string; light: [string, string]; dark: [string, string] };

/** Soft background and strong color of each entry type */
export const TypeColors: Record<EntryType, TypeStyle> = {
  income: { label: 'Income', letter: 'I', light: ['#E1F2EF', '#0F7B6C'], dark: ['#12332F', '#4FD1BE'] },
  expense: { label: 'Expense', letter: 'E', light: ['#FFEDD5', '#C2410C'], dark: ['#3D2414', '#FB9A5B'] },
  daily: { label: 'Daily', letter: 'D', light: ['#EDE9FE', '#7C3AED'], dark: ['#2A2147', '#B79CFA'] },
  savings: { label: 'Savings', letter: 'S', light: ['#ECF5DC', '#4D7C0F'], dark: ['#26331A', '#A8D46A'] },
  card: { label: 'Credit card', letter: 'C', light: ['#DBEAFE', '#2563EB'], dark: ['#172A4A', '#7FAAF7'] },
};

/** Monthly costs card: amber, so it doesn't read as Performance's red */
export const AmberColors = { light: ['#FEF3C7', '#D97706', '#FDECC8', '#F59E0B'], dark: ['#3A2C0D', '#FBBF24', '#4A3A12', '#F59E0B'] };

export const Spacing = { one: 4, two: 8, three: 12, four: 16, five: 24, six: 32 };

export const Radius = { small: 10, medium: 14, large: 22 };

export const Fonts = { tabular: { fontVariant: ['tabular-nums' as const] } };
