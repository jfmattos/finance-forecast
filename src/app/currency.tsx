import { ScrollView, StyleSheet, View } from 'react-native';

import { Card, Icon, PressableRow, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CURRENCIES, formatMoney } from '@/lib/money';
import { updateSettings, useSettings } from '@/store/settings';

export default function CurrencyScreen() {
  const theme = useTheme();
  const { currency } = useSettings();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.body}>
      <Card>
        {CURRENCIES.map((c, i) => {
          const on = c.code === currency;
          return (
            <PressableRow
              key={c.code}
              onPress={() => updateSettings({ currency: c.code })}
              accessibilityState={{ selected: on }}
              style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyBold">{c.name}</Text>
                <Text variant="small" color="textSecondary">
                  {c.code} · {formatMoney(123_456, c)}
                </Text>
              </View>
              {on && <Icon name="check" size={18} color={theme.accent} />}
            </PressableRow>
          );
        })}
      </Card>
      <Text variant="small" color="textMuted" style={{ marginHorizontal: 4 }}>
        Changing the currency changes how amounts are shown. It doesn&apos;t convert them.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 12, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
});
