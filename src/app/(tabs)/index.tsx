import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { monthCells, weeks, WEEKDAYS } from '@/components/month-grid';
import { StartingBalanceHint } from '@/components/starting-balance-hint';
import { Card, Segmented, Text, tabular } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useDays, useMoney, useToday } from '@/hooks/use-ledger';
import { useRangeColor, useTheme } from '@/hooks/use-theme';
import type { Day } from '@/lib/balance';
import { addMonths, daysInMonth, makeDate, parts } from '@/lib/dates';
import { MONTHS, MONTHS_SHORT } from '@/lib/labels';
import { formatShort } from '@/lib/money';
import type { ISODate } from '@/lib/types';

const MONTH_COUNT = 12;

type Month = { year: number; month: number };

function useHorizon() {
  const todayDate = useToday();
  const { year, month } = parts(todayDate);
  const months: Month[] = Array.from({ length: MONTH_COUNT }, (_, i) => parts(addMonths(makeDate(year, month, 1), i)));
  const last = months[MONTH_COUNT - 1];
  const days = useDays(makeDate(year, month, 1), makeDate(last.year, last.month, daysInMonth(last.year, last.month)));
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  return { months, byDate, todayDate };
}

export default function ForecastScreen() {
  const theme = useTheme();
  const [view, setView] = useState<'calendar' | 'table'>('calendar');
  const horizon = useHorizon();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.header}>
        <Text variant="title">Forecast</Text>
        <Segmented
          options={[
            { value: 'calendar', label: 'Calendar' },
            { value: 'table', label: 'Table' },
          ]}
          value={view}
          onChange={setView}
          style={{ width: 176 }}
        />
      </View>
      <StartingBalanceHint style={{ marginHorizontal: Spacing.four, marginBottom: 12 }} />
      {view === 'calendar' ? <CalendarView {...horizon} /> : <TableView {...horizon} />}
    </SafeAreaView>
  );
}

const openDay = (date: ISODate) => router.push({ pathname: '/day/[date]', params: { date } });

function CalendarView({ months, byDate, todayDate }: { months: Month[]; byDate: Map<ISODate, Day>; todayDate: ISODate }) {
  const theme = useTheme();
  const money = useMoney();
  const range = useRangeColor();

  return (
    <FlatList
      data={months}
      keyExtractor={(m) => `${m.year}-${m.month}`}
      contentContainerStyle={styles.list}
      renderItem={({ item: m }) => {
        const end = byDate.get(makeDate(m.year, m.month, daysInMonth(m.year, m.month)));
        return (
          <Card style={{ padding: 12 }}>
            <View style={styles.monthHead}>
              <Text variant="heading" style={{ fontSize: 16 }}>
                {MONTHS[m.month - 1]} {m.year}
              </Text>
              {end && (
                <Text variant="small" color="textSecondary">
                  ends at{' '}
                  <Text variant="smallBold" color={end.balance < 0 ? theme.negative : range(end.balance)[1]}>
                    {money(end.balance)}
                  </Text>
                </Text>
              )}
            </View>
            <View style={styles.weekRow}>
              {WEEKDAYS.map((w, i) => (
                <Text key={i} variant="smallBold" color="textMuted" style={styles.weekday}>
                  {w}
                </Text>
              ))}
            </View>
            {weeks(monthCells(m.year, m.month)).map((week, wi) => (
              <View key={wi} style={[styles.weekRow, { marginTop: 3 }]}>
                {week.map((c, ci) => {
                  if (!c) return <View key={ci} style={styles.cell} />;
                  const day = byDate.get(c.date);
                  const [bg, fg] = range(day?.balance ?? 0);
                  const isToday = c.date === todayDate;
                  return (
                    <Pressable
                      key={ci}
                      onPress={() => openDay(c.date)}
                      accessibilityLabel={`${MONTHS_SHORT[m.month - 1]} ${c.day}, ${money(day?.balance ?? 0)}`}
                      style={[styles.cell, { backgroundColor: bg }, isToday && { borderWidth: 2, borderColor: theme.text }]}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: fg }}>{c.day}</Text>
                      <Text style={[{ fontSize: 10, fontWeight: '600', color: fg, textAlign: 'right' }, tabular]} numberOfLines={1}>
                        {formatShort(day?.balance ?? 0)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </Card>
        );
      }}
    />
  );
}

function TableView({ months, byDate, todayDate }: { months: Month[]; byDate: Map<ISODate, Day>; todayDate: ISODate }) {
  const theme = useTheme();
  const range = useRangeColor();
  const current = parts(todayDate);
  // Size the 31 rows to the space left on screen, so a whole month shows without scrolling
  const [rowHeight, setRowHeight] = useState(26);
  const fit = (height: number) => {
    const chrome = styles.list.paddingBottom + 2 * TABLE_PADDING + styles.tableHead.height + styles.tableHead.marginBottom;
    setRowHeight(Math.max(18, Math.min(28, (height - chrome) / 31)));
  };
  const box = { height: rowHeight, justifyContent: 'center' as const };
  const fontSize = rowHeight < 20 ? 12 : 13;

  return (
    <ScrollView contentContainerStyle={styles.list} onLayout={(e) => fit(e.nativeEvent.layout.height)}>
      <Card style={{ padding: TABLE_PADDING, flexDirection: 'row' }}>
        <View style={{ width: 26 }}>
          <View style={styles.tableHead} />
          {Array.from({ length: 31 }, (_, i) => (
            <View key={i} style={box}>
              <Text variant="smallBold" color="textMuted" style={[{ fontSize: 11 }, tabular]}>
                {i + 1}
              </Text>
            </View>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {months.map((m) => {
            const isCurrent = m.year === current.year && m.month === current.month;
            return (
              <View key={`${m.year}-${m.month}`} style={{ width: 78, marginLeft: 3 }}>
                <View style={[styles.tableHead, { backgroundColor: isCurrent ? theme.accent : theme.subtle }]}>
                  <Text variant="bodyBold" color={isCurrent ? theme.onAccent : 'text'} style={{ fontSize: 13 }}>
                    {MONTHS_SHORT[m.month - 1]}
                  </Text>
                  <Text variant="small" color={isCurrent ? theme.onAccent : 'textSecondary'} style={{ fontSize: 10 }}>
                    {m.year}
                  </Text>
                </View>
                {Array.from({ length: 31 }, (_, i) => {
                  if (i + 1 > daysInMonth(m.year, m.month)) return <View key={i} style={box} />;
                  const date = makeDate(m.year, m.month, i + 1);
                  const balance = byDate.get(date)?.balance ?? 0;
                  const [bg, fg] = range(balance);
                  return (
                    <View key={i} style={box}>
                      <Pressable
                        onPress={() => openDay(date)}
                        style={[styles.tableCell, { height: rowHeight - 2, backgroundColor: bg }, date === todayDate && { borderWidth: 2, borderColor: theme.text }]}>
                        <Text style={[{ fontSize, fontWeight: '700', color: fg }, tabular]}>{formatShort(balance)}</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </Card>
    </ScrollView>
  );
}

const TABLE_PADDING = 10;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingTop: 12, paddingBottom: 8 },
  list: { paddingHorizontal: Spacing.four, paddingBottom: 12, gap: 14 },
  monthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  weekRow: { flexDirection: 'row', gap: 3 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 10 },
  cell: { flex: 1, height: 42, borderRadius: 8, paddingHorizontal: 4, paddingVertical: 3, justifyContent: 'space-between' },
  tableHead: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  tableCell: { borderRadius: 6, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 8 },
});
