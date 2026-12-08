import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayEntries } from '@/components/day-entries';
import { Button, RoundButton, Text } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { Spacing } from '@/constants/theme';
import { useDay, useMoney } from '@/hooks/use-ledger';
import { useRangeColor, useTheme } from '@/hooks/use-theme';
import { addDays } from '@/lib/dates';
import { dayLabel, shortDayLabel } from '@/lib/labels';

/** The day panel: opened by tapping a day on the Forecast calendar or table */
export default function DayPanel() {
  const params = useLocalSearchParams<{ date: string }>();
  const [date, setDate] = useState(params.date);
  const day = useDay(date);
  const previous = useDay(addDays(date, -1));
  const theme = useTheme();
  const money = useMoney();
  const range = useRangeColor();
  const insets = useSafeAreaInsets();
  const [bg, fg] = range(day.balance);
  const dayTotal = day.balance - previous.balance;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? insets.top + 8 : 16 }]}>
        <View style={styles.nav}>
          <RoundButton icon="back" label="Previous day" onPress={() => setDate(addDays(date, -1))} />
          <Text variant="heading" style={{ fontSize: 20, marginHorizontal: 6 }}>
            {dayLabel(date)}
          </Text>
          <RoundButton icon="forward" label="Next day" onPress={() => setDate(addDays(date, 1))} />
        </View>
        <RoundButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ borderRadius: 16 }} />
      </View>

      <SwipePager
        page={date}
        onPrevious={() => setDate(addDays(date, -1))}
        onNext={() => setDate(addDays(date, 1))}
        style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
          <View style={[styles.balance, { backgroundColor: bg }]}>
            <Text variant="smallBold" color={fg} style={{ fontSize: 13 }}>
              Balance at end of day
            </Text>
            <Text variant="big" color={fg}>
              {money(day.balance)}
            </Text>
            <View style={styles.pair}>
              <View style={styles.pill}>
                <Text variant="smallBold" color={fg} style={{ fontSize: 11, opacity: 0.8 }}>
                  Previous day
                </Text>
                <Text variant="amount" color={fg} style={{ fontSize: 14 }}>
                  {money(previous.balance)}
                </Text>
              </View>
              <View style={styles.pill}>
                <Text variant="smallBold" color={fg} style={{ fontSize: 11, opacity: 0.8 }}>
                  This day
                </Text>
                <Text variant="amount" color={fg} style={{ fontSize: 14 }}>
                  {dayTotal > 0 ? '+' : ''}
                  {money(dayTotal)}
                </Text>
              </View>
            </View>
          </View>

          <Text variant="section" color="textSecondary" style={{ marginLeft: 4 }}>
            Entries
          </Text>
          <DayEntries day={day} />

          <Button
            label={`Add entry on ${shortDayLabel(date)}`}
            icon="add"
            onPress={() => router.push({ pathname: '/entry', params: { date } })}
            style={{ marginTop: 8 }}
          />
        </ScrollView>
      </SwipePager>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingBottom: 12 },
  nav: { flexDirection: 'row', alignItems: 'center' },
  body: { paddingHorizontal: Spacing.four, gap: 12 },
  balance: { padding: 16, borderRadius: 22 },
  pair: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pill: { flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.45)' },
});
