import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, IconChip, RoundButton, Text, TypeChip, type IconName } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { AmberColors, RangeColors, Spacing } from '@/constants/theme';
import { useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { dailyCostPerDay } from '@/lib/daily-cost';
import { parts } from '@/lib/dates';
import { MONTHS_SHORT } from '@/lib/labels';
import { monthTotals } from '@/lib/totals';
import type { EntryType } from '@/lib/types';
import { useEntries } from '@/store/entries';
import { useMonthlyDailyCost } from '@/store/expected';

export type CardKey = 'performance' | 'saved' | 'costs' | 'average';

export default function TotalsScreen() {
  const theme = useTheme();
  const money = useMoney();
  const todayDate = useToday();
  const entries = useEntries();
  const daily = useMonthlyDailyCost();
  const [{ year, month }, setMonth] = useState(() => parts(todayDate));
  const t = useMemo(() => monthTotals(entries, daily, todayDate, year, month), [entries, daily, todayDate, year, month]);

  const shift = (n: number) => {
    const index = year * 12 + (month - 1) + n;
    setMonth({ year: Math.floor(index / 12), month: (index % 12) + 1, day: 1 });
  };
  const open = (card: CardKey) => router.push({ pathname: '/year/[card]', params: { card, year: String(year) } });

  const positive = t.performance >= 0;
  const [perfBg, perfFg] = RangeColors[theme.scheme][positive ? 1 : 3];
  const [perfChip] = RangeColors[theme.scheme][positive ? 0 : 4];
  const amber = AmberColors[theme.scheme];
  const savings = typeColors('savings', theme.scheme);
  const dailyC = typeColors('daily', theme.scheme);
  const costShare = t.income > 0 ? t.monthlyCosts / t.income : t.monthlyCosts > 0 ? 1 : 0;
  const plan = dailyCostPerDay(year, month, daily);

  const movements: [EntryType, string, number, boolean?][] = [
    ['income', 'Income', t.movements.income],
    ['expense', 'Expenses', t.movements.expense],
    ['daily', 'Daily', t.movements.daily],
    ['savings', 'Savings', t.movements.savings],
    ['card', 'Credit card', t.movements.card],
    ['daily', `Daily cost × ${t.forecastDays}`, t.movements.forecast, true],
  ];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.header}>
        <Text variant="title">Totals</Text>
        <View style={[styles.monthPicker, { backgroundColor: theme.element }]}>
          <RoundButton icon="back" label="Previous month" onPress={() => shift(-1)} style={{ backgroundColor: 'transparent' }} />
          <Text variant="bodyBold" style={{ fontSize: 13, paddingHorizontal: 4 }}>
            {MONTHS_SHORT[month - 1]} {year}
          </Text>
          <RoundButton icon="forward" label="Next month" onPress={() => shift(1)} style={{ backgroundColor: 'transparent' }} />
        </View>
      </View>

      <SwipePager page={year * 12 + month} onPrevious={() => shift(-1)} onNext={() => shift(1)} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.grid}>
            <StatCard
              onPress={() => open('performance')}
              background={perfBg}
              icon={positive ? 'up' : 'down'}
              chip={[perfChip, perfFg]}
              title="Performance"
              titleColor={perfFg}
              value={money(t.performance)}
              valueColor={perfFg}
              caption={positive ? 'money left over' : 'spent more than earned'}
              captionColor={perfFg}
            />
            <StatCard
              onPress={() => open('saved')}
              icon="savings"
              chip={[savings.soft, savings.strong]}
              title="Saved"
              value={`${Math.round(t.saved * 100)}%`}
              caption={t.saved > 0 ? 'of income saved' : 'nothing saved'}
              bar={[t.saved, savings.strong, savings.soft]}
            />
            <StatCard
              onPress={() => open('costs')}
              icon="home"
              chip={[amber[0], amber[1]]}
              title="Monthly costs"
              value={money(t.monthlyCosts)}
              caption={t.income > 0 ? `${Math.round(costShare * 100)}% of income` : 'no income yet'}
              bar={[costShare, amber[3], amber[2]]}
            />
            <StatCard
              onPress={() => open('average')}
              icon="cup"
              chip={[dailyC.soft, dailyC.strong]}
              title="Daily average"
              value={money(t.dailyAverage)}
              caption={`plan: ${money(plan)} a day`}
              bar={[plan > 0 ? t.dailyAverage / plan : 0, dailyC.strong, dailyC.soft]}
            />
          </View>

          <Text variant="section" color="textSecondary" style={{ marginTop: 6, marginLeft: 4 }}>
            Movements
          </Text>
          <Card>
            {movements.map(([type, label, value, dashed], i) => (
              <View key={label} style={[styles.move, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
                <TypeChip type={type} size={30} dashed={dashed} />
                <Text variant="body" style={{ flex: 1 }}>
                  {label}
                </Text>
                <Text variant="amount">{money(value)}</Text>
              </View>
            ))}
          </Card>
        </ScrollView>
      </SwipePager>
    </SafeAreaView>
  );
}

function StatCard(props: {
  onPress: () => void;
  background?: string;
  icon: IconName;
  chip: [string, string];
  title: string;
  titleColor?: string;
  value: string;
  valueColor?: string;
  caption: string;
  captionColor?: string;
  /** [share from 0 to 1, fill, track] */
  bar?: [number, string, string];
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={props.onPress} style={({ pressed }) => [styles.stat, { backgroundColor: props.background ?? theme.card }, pressed && { opacity: 0.8 }]}>
      <View style={styles.statHead}>
        <IconChip name={props.icon} soft={props.chip[0]} strong={props.chip[1]} size={32} />
        <Text variant="bodyBold" color={props.titleColor ?? 'text'} style={{ fontSize: 13, flexShrink: 1 }}>
          {props.title}
        </Text>
      </View>
      <View>
        <Text variant="value" color={props.valueColor ?? 'text'} numberOfLines={1} adjustsFontSizeToFit>
          {props.value}
        </Text>
        <Text variant="small" color={props.captionColor ?? 'textSecondary'} style={{ marginTop: 2 }}>
          {props.caption}
        </Text>
        {props.bar && (
          <View style={[styles.track, { backgroundColor: props.bar[2] }]}>
            <View style={[styles.fill, { backgroundColor: props.bar[1], width: `${Math.min(100, Math.max(0, props.bar[0] * 100))}%` }]} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingTop: 12, paddingBottom: 8 },
  monthPicker: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 3 },
  body: { paddingHorizontal: Spacing.four, paddingBottom: 24, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48.5%', flexGrow: 1, flexBasis: '45%', minHeight: 140, padding: 14, borderRadius: 22, justifyContent: 'space-between', gap: 10 },
  statHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { height: 6, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  move: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 48 },
});
