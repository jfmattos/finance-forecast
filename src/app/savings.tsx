import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { MoneyInput } from '@/components/money-input';
import { Card, Icon, IconChip, PressableRow, RoundButton, SectionTitle, Text } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { Spacing } from '@/constants/theme';
import { useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { parts } from '@/lib/dates';
import { MONTHS_SHORT } from '@/lib/labels';
import { useEntries } from '@/store/entries';
import { setSavingsGoal, useSettings } from '@/store/settings';

/** Money set aside this year against a yearly goal, and how much was saved each month */
export default function SavingsScreen() {
  const theme = useTheme();
  const money = useMoney();
  const today = parts(useToday());
  const [year, setYear] = useState(today.year);
  const entries = useEntries();
  const { savingsGoals } = useSettings();
  const goal = savingsGoals[year] ?? 0;
  const [editingGoal, setEditingGoal] = useState(false);
  const c = typeColors('savings', theme.scheme);

  const byMonth = Array.from({ length: 12 }, (_, i) => {
    const prefix = `${year}-${String(i + 1).padStart(2, '0')}-`;
    return entries.filter((e) => e.type === 'savings' && e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0);
  });
  const saved = byMonth.reduce((a, b) => a + b, 0);
  const share = goal > 0 ? Math.min(1, saved / goal) : 0;
  const left = Math.max(0, goal - saved);
  // Months still ahead, the current one included
  const monthsLeft = year > today.year ? 12 : year === today.year ? 12 - today.month + 1 : 0;
  const max = Math.max(1, ...byMonth);
  const isFuture = (m: number) => year > today.year || (year === today.year && m > today.month);

  return (
    <SwipePager page={year} onPrevious={() => setYear(year - 1)} onNext={() => setYear(year + 1)} style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <Card style={{ padding: 16, gap: 12 }}>
          <View style={styles.between}>
            <View style={styles.row}>
              <IconChip name="savings" soft={c.soft} strong={c.strong} />
              <View>
                <Text variant="smallBold" color="textSecondary">
                  Saved in {year}
                </Text>
                <Text variant="big" style={{ fontSize: 24 }}>
                  {money(saved)}
                </Text>
              </View>
            </View>
            <View style={[styles.row, { gap: 4 }]}>
              <RoundButton icon="back" label="Previous year" onPress={() => setYear(year - 1)} />
              <RoundButton icon="forward" label="Next year" onPress={() => setYear(year + 1)} />
            </View>
          </View>

          {goal > 0 && (
            <View>
              <View style={[styles.between, { marginBottom: 6 }]}>
                <Text variant="smallBold" color={c.strong}>
                  {Math.round(share * 100)}% of goal
                </Text>
                <Text variant="smallBold" color="textSecondary">
                  {left > 0 ? `${money(left, { whole: true })} to go` : 'Goal reached'}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: c.soft }]}>
                <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: c.strong }]} />
              </View>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <PressableRow onPress={() => setEditingGoal(!editingGoal)} style={[styles.box, { backgroundColor: theme.background }]}>
              <View style={{ flex: 1 }}>
                <Text variant="smallBold" color="textSecondary" style={{ fontSize: 11 }}>
                  Year goal
                </Text>
                <Text variant="amount">{goal > 0 ? money(goal, { whole: true }) : 'Set a goal'}</Text>
              </View>
              <Icon name="pencil" size={16} color={theme.textSecondary} />
            </PressableRow>
            <View style={[styles.box, { backgroundColor: theme.background }]}>
              <View>
                <Text variant="smallBold" color="textSecondary" style={{ fontSize: 11 }}>
                  Needed per month
                </Text>
                <Text variant="amount">
                  {goal > 0 && monthsLeft > 0 ? money(Math.ceil(left / monthsLeft), { whole: true }) : '—'}
                  {goal > 0 && monthsLeft > 0 && (
                    <Text variant="small" color="textSecondary">
                      {' '}
                      · {monthsLeft} left
                    </Text>
                  )}
                </Text>
              </View>
            </View>
          </View>

          {editingGoal && (
            <View style={styles.row}>
              <Text variant="smallBold" color="textSecondary">
                Goal for {year}
              </Text>
              <MoneyInput
                value={goal || null}
                autoFocus
                onChange={(cents) => {
                  setSavingsGoal(year, cents ?? 0);
                  setEditingGoal(false);
                }}
                style={{ flex: 1 }}
              />
            </View>
          )}
        </Card>

        <View>
          <SectionTitle>Saved each month</SectionTitle>
          <Card style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
            {byMonth.map((v, i) => {
              const now = year === today.year && i + 1 === today.month;
              const future = isFuture(i + 1);
              return (
                <View key={i} style={styles.monthRow}>
                  <Text variant="smallBold" color={future ? 'textMuted' : 'text'} style={{ width: 56, fontSize: 13 }}>
                    {MONTHS_SHORT[i]}
                    {now && <Text variant="smallBold" color="accent" style={{ fontSize: 10 }}> NOW</Text>}
                  </Text>
                  <View style={[styles.monthTrack, { backgroundColor: theme.subtle }]}>
                    <View style={[styles.monthFill, { width: `${(v / max) * 100}%`, backgroundColor: c.strong }]} />
                  </View>
                  <Text variant="amount" color={future && !v ? 'textMuted' : 'text'} style={{ width: 96, textAlign: 'right', fontSize: 13 }}>
                    {future && !v ? '—' : money(v)}
                  </Text>
                </View>
              );
            })}
          </Card>
        </View>
      </ScrollView>
    </SwipePager>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  box: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 14 },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 32 },
  monthTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  monthFill: { height: 8, borderRadius: 4 },
});
