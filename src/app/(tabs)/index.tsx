import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { monthCells, weeks, WEEKDAYS } from '@/components/month-grid';
import { StartingBalanceHint } from '@/components/starting-balance-hint';
import { Card, RoundButton, Segmented, Text, TypeChip, tabular } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { Spacing } from '@/constants/theme';
import { useDays, useMoney, useToday } from '@/hooks/use-ledger';
import { useRangeColor, useTheme } from '@/hooks/use-theme';
import { emptySums, type Day, type DaySums } from '@/lib/balance';
import { addMonths, daysInMonth, makeDate, parts } from '@/lib/dates';
import { MONTHS, MONTHS_SHORT } from '@/lib/labels';
import { formatShort } from '@/lib/money';
import type { EntryType, ISODate } from '@/lib/types';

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

/** The columns after the day, in the order of the entry types */
const COLUMNS: EntryType[] = ['income', 'expense', 'daily', 'savings', 'card'];

/** What a day's column shows: the Daily column adds the daily cost still to come */
function columnValue(day: DaySums, type: EntryType) {
  return type === 'daily' ? day.daily + day.forecast : day[type];
}

/** One month at a time: each day's movements by type, then the balance at the end of the day */
function TableView({ months, byDate, todayDate }: { months: Month[]; byDate: Map<ISODate, Day>; todayDate: ISODate }) {
  const theme = useTheme();
  const money = useMoney();
  const range = useRangeColor();
  const [index, setIndex] = useState(0);
  const m = months[index];
  const length = daysInMonth(m.year, m.month);
  const days = Array.from({ length }, (_, i) => byDate.get(makeDate(m.year, m.month, i + 1)));
  const totals = emptySums();
  for (const d of days) if (d) for (const k of Object.keys(totals) as (keyof DaySums)[]) totals[k] += d[k];
  const end = days[length - 1];

  // Size the rows to the space left on screen, so a whole month and its totals show without scrolling
  const [rowHeight, setRowHeight] = useState(24);
  const fit = (height: number) => {
    const chrome = styles.list.paddingBottom + 2 * TABLE_PADDING + NAV_HEIGHT + HEAD_HEIGHT + TOTAL_GAP;
    setRowHeight(Math.max(18, Math.min(28, (height - chrome) / 32)));
  };
  const fontSize = rowHeight < 21 ? 11 : 12;

  const row = (
    key: string,
    label: string,
    values: DaySums | undefined,
    balance: number | undefined,
    { today = false, total = false, date }: { today?: boolean; total?: boolean; date?: ISODate } = {},
  ) => {
    const [bg, fg] = range(balance ?? 0);
    const weight = total ? '800' : '600';
    const content = (
      <>
        <Text style={[styles.dayCol, { fontSize, fontWeight: total || today ? '800' : '600', color: today ? theme.accent : theme.textMuted }]}>{label}</Text>
        {COLUMNS.map((type) => {
          const value = values ? columnValue(values, type) : 0;
          // Only the daily cost still to come: shown lighter, as a projection
          const projected = type === 'daily' && !total && values !== undefined && values.daily === 0;
          return (
            <Text
              key={type}
              numberOfLines={1}
              style={[styles.valueCol, tabular, { fontSize, fontWeight: weight, color: projected ? theme.textMuted : theme.text }]}>
              {value ? formatShort(value) : ''}
            </Text>
          );
        })}
        <View style={[styles.balanceCol, { height: rowHeight - 3, backgroundColor: bg }]}>
          <Text numberOfLines={1} style={[tabular, { fontSize, fontWeight: '700', color: fg }]}>
            {formatShort(balance ?? 0)}
          </Text>
        </View>
      </>
    );
    const rowStyle = [styles.row, { height: rowHeight }, today && { backgroundColor: theme.subtle }];
    if (!date) return <View key={key} style={[rowStyle, styles.totalRow, { borderTopColor: theme.border }]}>{content}</View>;
    return (
      <Pressable
        key={key}
        onPress={() => openDay(date)}
        accessibilityLabel={`${MONTHS_SHORT[m.month - 1]} ${label}, ${money(balance ?? 0)}`}
        style={({ pressed }) => [rowStyle, pressed && { opacity: 0.6 }]}>
        {content}
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.list} onLayout={(e) => fit(e.nativeEvent.layout.height)}>
      <SwipePager
        page={index}
        onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
        onNext={index < months.length - 1 ? () => setIndex(index + 1) : undefined}>
        <Card style={{ padding: TABLE_PADDING }}>
          <View style={styles.nav}>
            <RoundButton icon="back" label="Previous month" onPress={() => setIndex(Math.max(0, index - 1))} style={index === 0 && { opacity: 0.3 }} />
            <Text variant="heading" style={{ fontSize: 16 }}>
              {MONTHS[m.month - 1]} {m.year}
            </Text>
            <RoundButton
              icon="forward"
              label="Next month"
              onPress={() => setIndex(Math.min(months.length - 1, index + 1))}
              style={index === months.length - 1 && { opacity: 0.3 }}
            />
          </View>
          <View style={[styles.row, { height: HEAD_HEIGHT }]}>
            <View style={styles.dayCol} />
            {COLUMNS.map((type) => (
              <View key={type} style={[styles.valueCol, { alignItems: 'flex-end' }]}>
                <TypeChip type={type} size={20} />
              </View>
            ))}
            <Text variant="smallBold" color="textMuted" style={[styles.balanceHead, { fontSize: 11 }]}>
              Balance
            </Text>
          </View>
          {days.map((d, i) => {
            const date = makeDate(m.year, m.month, i + 1);
            return row(date, String(i + 1), d, d?.balance, { date, today: date === todayDate });
          })}
          {row('total', 'Σ', totals, end?.balance, { total: true })}
        </Card>
      </SwipePager>
    </ScrollView>
  );
}

const TABLE_PADDING = 10;
const NAV_HEIGHT = 40;
const HEAD_HEIGHT = 26;
/** The totals row's border and margin */
const TOTAL_GAP = 6;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingTop: 12, paddingBottom: 8 },
  list: { paddingHorizontal: Spacing.four, paddingBottom: 12, gap: 14 },
  monthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  weekRow: { flexDirection: 'row', gap: 3 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 10 },
  cell: { flex: 1, height: 42, borderRadius: 8, paddingHorizontal: 4, paddingVertical: 3, justifyContent: 'space-between' },
  nav: { height: NAV_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 6 },
  totalRow: { borderTopWidth: 1, marginTop: TOTAL_GAP - 1, borderRadius: 0 },
  dayCol: { width: 22, textAlign: 'right' },
  valueCol: { flex: 1, textAlign: 'right' },
  balanceCol: { width: 62, borderRadius: 6, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 6 },
  balanceHead: { width: 62, textAlign: 'right', paddingRight: 6 },
});
