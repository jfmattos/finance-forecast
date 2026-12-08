import { ScrollView, StyleSheet, View } from 'react-native';

import { Card, Icon, PressableRow, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { updateSettings, useSettings, type Appearance } from '@/store/settings';

const OPTIONS: { value: Appearance; label: string; sub: string }[] = [
  { value: 'auto', label: 'Auto', sub: "Follows your phone's setting" },
  { value: 'light', label: 'Light', sub: 'Always light' },
  { value: 'dark', label: 'Dark', sub: 'Always dark' },
];

export default function AppearanceScreen() {
  const theme = useTheme();
  const { appearance } = useSettings();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.body}>
      <Card>
        {OPTIONS.map((o, i) => (
          <PressableRow
            key={o.value}
            onPress={() => updateSettings({ appearance: o.value })}
            accessibilityState={{ selected: o.value === appearance }}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyBold">{o.label}</Text>
              <Text variant="small" color="textSecondary">
                {o.sub}
              </Text>
            </View>
            {o.value === appearance && <Icon name="check" size={18} color={theme.accent} />}
          </PressableRow>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
});
