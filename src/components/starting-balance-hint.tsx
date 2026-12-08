import { router } from 'expo-router';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button, Icon, Text } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/store/entries';

/**
 * Shown while there are no entries: the forecast starts at 0 today until the person adds their
 * current balance, which becomes the starting balance.
 */
export function StartingBalanceHint({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const entries = useEntries();
  if (entries.length > 0) return null;

  return (
    <View style={[styles.box, { backgroundColor: theme.accentSoft }, style]}>
      <View style={styles.row}>
        <Icon name="money" size={22} color={theme.accentText} />
        <Text variant="small" color="accentText" style={{ flex: 1, lineHeight: 18 }}>
          Add your current balance as your first entry to start the forecast from it. Until then it
          starts at 0 today.
        </Text>
      </View>
      <Button label="Add starting balance" icon="add" onPress={() => router.push('/entry')} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 14, borderRadius: Radius.large, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
