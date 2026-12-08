import { router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui';
import { withFont } from '@/constants/fonts';
import { useTheme } from '@/hooks/use-theme';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Forecast', icon: 'calendar' },
  { name: 'balances', label: 'Balances', icon: 'list' },
  { name: 'totals', label: 'Totals', icon: 'chart' },
  { name: 'menu', label: 'Menu', icon: 'person' },
];

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}

/** Four tabs with the add button in the middle */
function TabBar({
  state,
  navigateToTab,
}: {
  state: { index: number; routes: { name: string; key: string }[] };
  navigateToTab: (routeKey: string) => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;

  const tab = (t: (typeof TABS)[number]) => {
    const on = current === t.name;
    const color = on ? theme.accent : theme.textSecondary;
    return (
      <Pressable
        key={t.name}
        onPress={() => {
          const route = state.routes.find((r) => r.name === t.name);
          if (route) navigateToTab(route.key);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={styles.tab}>
        <Icon name={t.icon} size={24} color={color} />
        <Text style={withFont([styles.label, { color, fontWeight: on ? '700' : '500' }])}>{t.label}</Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: theme.card, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 10) },
      ]}>
      {tab(TABS[0])}
      {tab(TABS[1])}
      <View style={styles.tab}>
        <Pressable
          onPress={() => router.push('/entry')}
          accessibilityLabel="Add entry"
          accessibilityRole="button"
          style={({ pressed }) => [styles.add, { backgroundColor: theme.accent }, pressed && { opacity: 0.8 }]}>
          <Icon name="add" size={26} color={theme.onAccent} />
        </Pressable>
      </View>
      {tab(TABS[2])}
      {tab(TABS[3])}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontSize: 11 },
  add: { width: 52, height: 52, borderRadius: 26, marginTop: -6, alignItems: 'center', justifyContent: 'center' },
});
