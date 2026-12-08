import { ScrollView, StyleSheet, View } from 'react-native';

import { MoneyInput } from '@/components/money-input';
import { Button, Card, Text } from '@/components/ui';
import { RangeColors, Spacing } from '@/constants/theme';
import { useCurrency, useMoney } from '@/hooks/use-ledger';
import { useTheme } from '@/hooks/use-theme';
import { DEFAULT_LIMITS, updateSettings, useSettings, type Settings } from '@/store/settings';

/**
 * Where each balance color starts. Each range owns its lower limit ("From"); its upper limit is
 * where the range above begins. The colors are fixed.
 */
export default function BalanceRangeScreen() {
  const theme = useTheme();
  const money = useMoney();
  const currency = useCurrency();
  const { limits } = useSettings();
  const colors = RangeColors[theme.scheme];

  const setLimit = (i: number, cents: number | null) => {
    if (cents === null) return;
    const next = [...limits] as Settings['limits'];
    next[i] = cents;
    // Keep the ranges in order: each limit stays below the one above it
    for (let k = 1; k < next.length; k++) if (next[k] >= next[k - 1]) next[k] = next[k - 1] - 100;
    updateSettings({ limits: next });
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled">
      <View style={[styles.note, { backgroundColor: theme.accentSoft }]}>
        <Text variant="small" color="accentText" style={{ lineHeight: 18 }}>
          Each color starts at the amount you set and goes up to where the color above begins. Amounts are in {currency.code}.
        </Text>
      </View>

      <Card>
        {colors.map(([bg, fg], i) => {
          // A balance that falls inside the range, to show its colors
          const sample =
            i === 0 ? limits[0] + 45_000 : i === 4 ? limits[3] - 50_000 : Math.round((limits[i] + limits[i - 1]) / 2);
          return (
            <View key={i} style={[styles.band, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
              <View style={[styles.swatch, { backgroundColor: bg }]}>
                <Text variant="smallBold" color={fg} style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>
                  {money(sample, { whole: true })}
                </Text>
              </View>
              {i < 4 ? (
                <View style={styles.rule}>
                  <Text variant="smallBold" color="textSecondary">
                    From
                  </Text>
                  <MoneyInput key={limits[i]} value={limits[i]} allowNegative onChange={(c) => setLimit(i, c)} style={{ width: 120 }} />
                  <Text variant="small" color="textSecondary">
                    {i === 0 ? 'and above' : `up to ${money(limits[i - 1], { whole: true })}`}
                  </Text>
                </View>
              ) : (
                <View style={styles.rule}>
                  <Text variant="bodyBold" color="textSecondary">
                    Anything below
                  </Text>
                  <Text variant="bodyBold">{money(limits[3], { whole: true })}</Text>
                </View>
              )}
            </View>
          );
        })}
      </Card>

      <Button label="Reset to defaults" kind="secondary" onPress={() => updateSettings({ limits: DEFAULT_LIMITS })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 14, paddingBottom: 40 },
  note: { padding: 12, borderRadius: 14 },
  band: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  swatch: { width: 76, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  rule: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
});
