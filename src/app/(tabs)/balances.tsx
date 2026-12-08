import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayEntries } from '@/components/day-entries';
import { StartingBalanceHint } from '@/components/starting-balance-hint';
import { Card, Icon, RoundButton, Text, TypeChip, tabular } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { Spacing } from '@/constants/theme';
import { useDays, useMoney, useToday } from '@/hooks/use-ledger';
import { useRangeColor, useTheme } from '@/hooks/use-theme';
import { groupByDate } from '@/lib/balance';
import { addDays, parts, weekday } from '@/lib/dates';
import { dayLabel, MONTHS, shortDayLabel, weekdayShort } from '@/lib/labels';
import type { EntryType } from '@/lib/types';
import { useEntries } from '@/store/entries';

const LOOK_AHEAD = 60;

export default function BalancesScreen() {
  const theme = useTheme();
  const money = useMoney();
  const range = useRangeColor();
  const todayDate = useToday();
  const entries = useEntries();
  const [selected, setSelected] = useState(todayDate);

  const weekStart = addDays(selected, -weekday(selected));
  const days = useDays(weekStart, addDays(selected, LOOK_AHEAD));
  const week = days.slice(0, 7);
  const day = days.find((d) => d.date === selected)!;
  const byDate = useMemo(() => groupByDate(entries), [entries]);

  const upcoming = days
    .filter((d) => d.date > selected && byDate.has(d.date))
    .slice(0, 5)
    .map((d) => {
      const list = byDate.get(d.date)!;
      const types = [...new Set(list.map((e) => e.type))] as EntryType[];
      const names = list.map((e) => e.description).filter(Boolean);
      return { day: d, types, what: names.length ? names.join(' + ') : `${list.length} entries` };
    });

  const { year, month } = parts(selected);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.header}>
        <View>
          <Text variant="title">Balances</Text>
          <Text variant="smallBold" color="textSecondary" style={{ fontSize: 13 }}>
            {MONTHS[month - 1]} {year}
          </Text>
        </View>
        {selected !== todayDate && (
          <Pressable onPress={() => setSelected(todayDate)} style={[styles.todayButton, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Text variant="bodyBold" style={{ fontSize: 13 }}>
              Today
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <SwipePager
          page={week[0].date}
          onPrevious={() => setSelected(addDays(selected, -7))}
          onNext={() => setSelected(addDays(selected, 7))}
          style={styles.strip}>
          <RoundButton icon="back" label="Previous week" onPress={() => setSelected(addDays(selected, -7))} />
          {week.map((d) => {
            const on = d.date === selected;
            return (
              <Pressable
                key={d.date}
                onPress={() => setSelected(d.date)}
                accessibilityState={{ selected: on }}
                style={[styles.stripDay, { backgroundColor: on ? theme.text : theme.card }]}>
                <Text variant="small" color={on ? theme.background : 'textSecondary'} style={{ fontSize: 10 }}>
                  {weekdayShort(d.date)}
                </Text>
                <Text variant="bodyBold" color={on ? theme.background : 'text'} style={tabular}>
                  {parts(d.date).day}
                </Text>
                <View style={[styles.dot, { backgroundColor: range(d.balance)[0] }]} />
              </Pressable>
            );
          })}
          <RoundButton icon="forward" label="Next week" onPress={() => setSelected(addDays(selected, 7))} />
        </SwipePager>

        <StartingBalanceHint />

        <SwipePager
          page={selected}
          onPrevious={() => setSelected(addDays(selected, -1))}
          onNext={() => setSelected(addDays(selected, 1))}>
          <Card style={{ padding: 16, gap: 12 }}>
            <View style={styles.dayHead}>
              <View style={{ flex: 1 }}>
                <Text variant="small" color="textSecondary" style={{ fontSize: 13 }}>
                  {dayLabel(selected)} · balance
                </Text>
                <Text variant="big" color={day.balance < 0 ? theme.negative : theme.text} style={{ marginTop: 4 }}>
                  {money(day.balance)}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push({ pathname: '/entry', params: { date: selected } })}
                accessibilityLabel={`Add entry to ${shortDayLabel(selected)}`}
                style={[styles.addDay, { backgroundColor: theme.accentSoft }]}>
                <Icon name="add" size={22} color={theme.accent} />
              </Pressable>
            </View>
            <View style={{ marginHorizontal: -16, marginBottom: -16 }}>
              <DayEntries day={day} />
            </View>
          </Card>
        </SwipePager>

        {upcoming.length > 0 && (
          <>
            <Text variant="section" color="textSecondary" style={{ marginTop: 4, marginLeft: 4 }}>
              Coming up
            </Text>
            {upcoming.map(({ day: d, types, what }) => {
              const [ubg, ufg] = range(d.balance);
              return (
                <Pressable key={d.date} onPress={() => setSelected(d.date)}>
                  <Card style={styles.upcoming}>
                    <Text variant="smallBold" color="textSecondary" style={{ width: 46 }}>
                      {shortDayLabel(d.date)}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 3 }}>
                      {types.map((t) => (
                        <TypeChip key={t} type={t} size={24} />
                      ))}
                    </View>
                    <Text variant="body" style={{ flex: 1, fontSize: 13 }} numberOfLines={1}>
                      {what}
                    </Text>
                    <View style={[styles.balancePill, { backgroundColor: ubg }]}>
                      <Text variant="amount" color={ufg} style={{ fontSize: 13 }}>
                        {money(d.balance, { whole: true })}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingTop: 12, paddingBottom: 8 },
  todayButton: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, justifyContent: 'center' },
  body: { paddingHorizontal: Spacing.four, paddingBottom: 24, gap: 10 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stripDay: { flex: 1, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addDay: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  balancePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
});
