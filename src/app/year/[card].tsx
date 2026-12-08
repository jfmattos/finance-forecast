import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Card, RoundButton, Text } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { AmberColors, Spacing } from '@/constants/theme';
import { useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { daysBetween, makeDate, parts } from '@/lib/dates';
import { MONTHS } from '@/lib/labels';
import { yearTotals, type MonthTotals } from '@/lib/totals';
import { useEntries } from '@/store/entries';
import { useMonthlyDailyCost } from '@/store/expected';

const TITLES = { performance: 'Performance', saved: 'Saved', costs: 'Monthly costs', average: 'Daily average' };
type CardKey = keyof typeof TITLES;

/** A Totals card for the whole year: the year figure, then every month */
export default function YearScreen() {
  const params = useLocalSearchParams<{ card: CardKey; year?: string }>();
  const card: CardKey = params.card in TITLES ? params.card : 'performance';
  const todayDate = useToday();
  const [year, setYear] = useState(Number(params.year) || parts(todayDate).year);
  const entries = useEntries();
  const daily = useMonthlyDailyCost();
  const theme = useTheme();
  const money = useMoney();
  const months = useMemo(() => yearTotals(entries, daily, todayDate, year), [entries, daily, todayDate, year]);

  const sum = (f: (m: MonthTotals) => number) => months.reduce((s, m) => s + f(m), 0);
  // Days of the year already lived, for the yearly daily average
  const current = parts(todayDate).year;
  const elapsed =
    year < current ? daysBetween(makeDate(year, 1, 1), makeDate(year + 1, 1, 1)) : year === current ? daysBetween(makeDate(year, 1, 1), todayDate) + 1 : 0;
  const income = sum((m) => m.income);
  const savings = sum((m) => m.movements.savings);
  const color = {
    performance: theme.accent,
    saved: typeColors('savings', theme.scheme).strong,
    costs: AmberColors[theme.scheme][3],
    average: typeColors('daily', theme.scheme).strong,
  }[card];

  const value = (m: MonthTotals) =>
    ({ performance: m.performance, saved: m.saved, costs: m.monthlyCosts, average: m.dailyAverage })[card];
  const show = (v: number) => (card === 'saved' ? `${Math.round(v * 100)}%` : money(v));
  const total =
    card === 'saved'
      ? income > 0
        ? savings / income
        : 0
      : card === 'average'
        ? elapsed > 0
          ? Math.round(sum((m) => m.movements.daily) / elapsed)
          : 0
        : sum(value);
  const max = Math.max(1, ...months.map((m) => Math.abs(value(m))));

  return (
    <>
      <Stack.Screen options={{ title: TITLES[card] }} />
      <SwipePager page={year} onPrevious={() => setYear(year - 1)} onNext={() => setYear(year + 1)} style={{ flex: 1 }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: theme.background }}
          contentContainerStyle={styles.body}>
          <Card style={{ padding: 16, gap: 10 }}>
            <View style={styles.yearRow}>
              <Text variant="smallBold" color="textSecondary">
                {card === 'average' ? `Average in ${year}` : `${year} total`}
              </Text>
              <View style={styles.yearPicker}>
                <RoundButton icon="back" label="Previous year" onPress={() => setYear(year - 1)} />
                <Text variant="bodyBold">{year}</Text>
                <RoundButton icon="forward" label="Next year" onPress={() => setYear(year + 1)} />
              </View>
            </View>
            <Text variant="big" color={total < 0 ? theme.negative : 'text'}>
              {show(total)}
            </Text>
          </Card>

          <Card style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            {months.map((m) => {
              const v = value(m);
              const share = card === 'saved' ? Math.min(1, v) : Math.abs(v) / max;
              return (
                <View key={m.month} style={styles.monthRow}>
                  <Text variant="smallBold" style={{ width: 84, fontSize: 13 }}>
                    {MONTHS[m.month - 1]}
                  </Text>
                  <View style={[styles.track, { backgroundColor: theme.subtle }]}>
                    <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: v < 0 ? theme.negative : color }]} />
                  </View>
                  <Text variant="amount" style={{ width: 104, textAlign: 'right', fontSize: 13 }} color={v < 0 ? theme.negative : 'text'}>
                    {show(v)}
                  </Text>
                </View>
              );
            })}
          </Card>
        </ScrollView>
      </SwipePager>
    </>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 12 },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  yearPicker: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 34 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
