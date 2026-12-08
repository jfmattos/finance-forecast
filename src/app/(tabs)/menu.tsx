import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, Icon, IconChip, PressableRow, SectionTitle, Text, type IconName } from '@/components/ui';
import { AmberColors, RangeColors, Spacing } from '@/constants/theme';
import { useCurrency, useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { parts } from '@/lib/dates';
import { useEntries } from '@/store/entries';
import { useMonthlyDailyCost } from '@/store/expected';
import { useSettings } from '@/store/settings';
import { useTags } from '@/store/tags';

const APPEARANCE = { auto: 'Auto', light: 'Light', dark: 'Dark' };

export default function MenuScreen() {
  const theme = useTheme();
  const money = useMoney();
  const currency = useCurrency();
  const settings = useSettings();
  const daily = useMonthlyDailyCost();
  const tags = useTags();
  const entries = useEntries();
  const year = parts(useToday()).year;
  const saved = entries.filter((e) => e.type === 'savings' && e.date.startsWith(`${year}-`)).reduce((s, e) => s + e.amount, 0);
  const symbol = money(0).replace(/[\d.,\s]/g, '');

  const dailyC = typeColors('daily', theme.scheme);
  const savingsC = typeColors('savings', theme.scheme);
  const amber = AmberColors[theme.scheme];
  const red = RangeColors[theme.scheme][3];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      <Text variant="title" style={styles.title}>
        Menu
      </Text>
      <ScrollView contentContainerStyle={styles.body}>
        <View>
          <SectionTitle>Planning</SectionTitle>
          <Card>
            <Row href="/daily-cost" icon="cup" chip={[dailyC.soft, dailyC.strong]} title="Daily cost" value={money(daily, { whole: true })} first />
            <Row href="/savings" icon="savings" chip={[savingsC.soft, savingsC.strong]} title="Savings" value={money(saved, { whole: true })} />
            <Row href="/tags" icon="tag" chip={[theme.subtle, theme.text]} title="Tags" value={String(tags.length)} />
          </Card>
        </View>

        <View>
          <SectionTitle>Settings</SectionTitle>
          <Card>
            <Row href="/currency" icon="money" chip={[amber[0], amber[1]]} title="Currency" value={`${currency.code} · ${symbol}`} first />
            <Row
              href="/balance-range"
              icon="palette"
              chip={[red[0], theme.negative]}
              title="Balance range"
              right={
                <View style={{ flexDirection: 'row', gap: 3 }}>
                  {RangeColors[theme.scheme].map(([bg]) => (
                    <View key={bg} style={{ width: 12, height: 18, borderRadius: 4, backgroundColor: bg }} />
                  ))}
                </View>
              }
            />
            <Row href="/appearance" icon="sun" chip={[theme.subtle, theme.text]} title="Appearance" value={APPEARANCE[settings.appearance]} />
          </Card>
        </View>

        <View style={[styles.soon, { borderColor: theme.border }]}>
          <IconChip name="cloud" soft={theme.subtle} strong={theme.textMuted} />
          <Text variant="bodyBold" color="textSecondary" style={{ flex: 1 }}>
            Account & sync
          </Text>
          <View style={[styles.badge, { backgroundColor: theme.subtle }]}>
            <Text variant="smallBold" color="textMuted" style={{ fontSize: 11 }}>
              SOON
            </Text>
          </View>
        </View>

        <Text variant="small" color="textMuted" style={{ textAlign: 'center' }}>
          Finance App · prototype
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  href,
  icon,
  chip,
  title,
  value,
  right,
  first,
}: {
  href: Href;
  icon: IconName;
  chip: [string, string];
  title: string;
  value?: string;
  right?: ReactNode;
  first?: boolean;
}) {
  const theme = useTheme();
  return (
    <PressableRow onPress={() => router.push(href)} style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
      <IconChip name={icon} soft={chip[0]} strong={chip[1]} />
      <Text variant="bodyBold" style={{ flex: 1 }}>
        {title}
      </Text>
      {right ?? (
        <Text variant="bodyBold" style={{ fontSize: 14, fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
      )}
      <Icon name="forward" size={14} color={theme.textMuted} />
    </PressableRow>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: Spacing.four, paddingTop: 12, paddingBottom: 12 },
  body: { paddingHorizontal: Spacing.four, paddingBottom: 24, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  soon: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
});
