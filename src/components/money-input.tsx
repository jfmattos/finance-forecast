import { useState } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui';
import { useCurrency, useMoney } from '@/hooks/use-ledger';
import { useTheme } from '@/hooks/use-theme';
import { formatPlain, parseMoney } from '@/lib/money';

/**
 * An amount field showing the currency symbol. Calls `onChange` with cents when the person
 * finishes typing; `allowNegative` lets them type a leading minus.
 */
export function MoneyInput({
  value,
  onChange,
  allowNegative,
  style,
  autoFocus,
}: {
  value: number | null;
  onChange: (cents: number | null) => void;
  allowNegative?: boolean;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
}) {
  const theme = useTheme();
  const currency = useCurrency();
  const symbol = useMoney()(0).replace(/[\d.,\s]/g, '');
  const show = (v: number | null) => (v === null ? '' : `${v < 0 ? '-' : ''}${formatPlain(Math.abs(v), currency)}`);
  const [text, setText] = useState(show(value));

  const commit = () => {
    const parsed = parseMoney(text);
    const negative = allowNegative && /^\s*[-−]/.test(text);
    const cents = parsed === null ? null : negative ? -parsed : parsed;
    onChange(cents);
    setText(show(cents));
  };

  return (
    <View style={[styles.box, { backgroundColor: theme.card, borderColor: theme.accent }, style]}>
      <Text variant="small" color="textMuted">
        {symbol}
      </Text>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={commit}
        onSubmitEditing={commit}
        autoFocus={autoFocus}
        keyboardType={allowNegative ? 'numbers-and-punctuation' : 'decimal-pad'}
        placeholder={formatPlain(0, currency)}
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { color: theme.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 10, borderRadius: 11, borderWidth: 1.5 },
  input: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '800', textAlign: 'right', fontVariant: ['tabular-nums'], paddingVertical: 0 },
});
