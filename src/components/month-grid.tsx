import { Pressable, StyleSheet, Text, View } from 'react-native';

import { withFont } from '@/constants/fonts';

import { daysInMonth, makeDate, weekday } from '@/lib/dates';
import type { ISODate } from '@/lib/types';

export const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export type Cell = { date: ISODate; day: number } | null;

/** The month's days laid out in weeks starting on Sunday, with blanks before the 1st */
export function monthCells(year: number, month: number): Cell[] {
  const cells: Cell[] = [];
  const offset = weekday(makeDate(year, month, 1));
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth(year, month); d++) cells.push({ date: makeDate(year, month, d), day: d });
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function weeks<T>(cells: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/** A plain month calendar for picking a date */
export function DatePickerGrid({
  year,
  month,
  selected,
  onSelect,
  colors,
}: {
  year: number;
  month: number;
  selected: ISODate;
  onSelect: (date: ISODate) => void;
  colors: { text: string; muted: string; accent: string; onAccent: string };
}) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.row}>
        {WEEKDAYS.map((w, i) => (
          <Text key={i} style={withFont([styles.weekday, { color: colors.muted }])}>
            {w}
          </Text>
        ))}
      </View>
      {weeks(monthCells(year, month)).map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((c, ci) => {
            const on = c?.date === selected;
            return (
              <Pressable
                key={ci}
                disabled={!c}
                onPress={() => c && onSelect(c.date)}
                style={[styles.day, on && { backgroundColor: colors.accent }]}>
                <Text style={withFont({ color: on ? colors.onAccent : colors.text, fontWeight: on ? '800' : '600', fontSize: 14 })}>
                  {c?.day ?? ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  day: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
