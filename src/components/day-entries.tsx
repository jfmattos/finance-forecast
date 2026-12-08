import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Icon, PressableRow, Text, TypeChip } from '@/components/ui';
import { useMoney } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { signedAmount, startingEntry, type Day } from '@/lib/balance';
import { daysInMonth, parts } from '@/lib/dates';
import type { Entry } from '@/lib/types';
import { seriesSize, useEntries } from '@/store/entries';
import { useMonthlyDailyCost } from '@/store/expected';

/** The entries of one day, plus the daily cost still expected on it */
export function DayEntries({ day }: { day: Day }) {
  const theme = useTheme();
  const money = useMoney();
  const entries = useEntries();
  const monthly = useMonthlyDailyCost();
  const list = entries.filter((e) => e.date === day.date).sort((a, b) => a.createdAt - b.createdAt);
  const startId = startingEntry(entries)?.id;
  const { year, month } = parts(day.date);

  if (!list.length && !day.forecast) {
    return (
      <Card style={{ padding: 18, alignItems: 'center' }}>
        <Text color="textMuted">No entries on this day</Text>
      </Card>
    );
  }

  return (
    <Card>
      {list.map((e, i) => (
        <EntryRow key={e.id} entry={e} first={i === 0} starting={e.id === startId} repeats={seriesSize(e, entries) > 1} />
      ))}
      {day.forecast > 0 && (
        <PressableRow
          onPress={() => router.push('/daily-cost')}
          style={[styles.row, list.length > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
          <TypeChip type="daily" dashed />
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold">Daily cost</Text>
            <Text variant="small" color="textSecondary">
              {money(monthly, { whole: true })} ÷ {daysInMonth(year, month)} days · resets at midnight
            </Text>
          </View>
          <Text variant="amount">{money(-day.forecast)}</Text>
          <Icon name="forward" size={14} color={theme.textMuted} />
        </PressableRow>
      )}
    </Card>
  );
}

export function EntryRow({ entry, first, starting, repeats }: { entry: Entry; first: boolean; starting: boolean; repeats: boolean }) {
  const theme = useTheme();
  const money = useMoney();
  const c = typeColors(entry.type, theme.scheme);
  const sub = [starting ? 'Starting balance' : c.label, repeats ? 'repeats monthly' : null, ...entry.tags.map((t) => `#${t}`)]
    .filter(Boolean)
    .join(' · ');
  return (
    <PressableRow
      onPress={() => router.push({ pathname: '/entry', params: { id: entry.id } })}
      style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
      <TypeChip type={entry.type} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyBold" numberOfLines={1}>
          {entry.description || c.label}
        </Text>
        <Text variant="small" color="textSecondary" numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Text variant="amount">{money(signedAmount(entry))}</Text>
      <Icon name="forward" size={14} color={theme.textMuted} />
    </PressableRow>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
});
