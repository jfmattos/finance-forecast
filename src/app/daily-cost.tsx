import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { MoneyInput } from '@/components/money-input';
import { Button, Card, Icon, IconChip, PressableRow, SectionTitle, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { dailyCostPerDay, monthlyDailyCost } from '@/lib/daily-cost';
import { addMonths, daysInMonth, parts } from '@/lib/dates';
import { MONTHS } from '@/lib/labels';
import type { ExpectedExpense } from '@/lib/types';
import { deleteExpected, saveExpected, useExpected } from '@/store/expected';

export default function DailyCostScreen() {
  const theme = useTheme();
  const money = useMoney();
  const items = useExpected();
  const total = monthlyDailyCost(items);
  const todayDate = useToday();
  const [editing, setEditing] = useState<ExpectedExpense | 'new' | null>(null);
  const c = typeColors('daily', theme.scheme);

  const months = [parts(todayDate), parts(addMonths(todayDate, 1))];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <Card style={{ padding: 16, gap: 12 }}>
          <View style={styles.row}>
            <IconChip name="cup" soft={c.soft} strong={c.strong} />
            <View>
              <Text variant="smallBold" color="textSecondary">
                Monthly total
              </Text>
              <Text variant="big" style={{ fontSize: 24 }}>
                {money(total)}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {months.map(({ year, month }, i) => (
              <View key={month} style={[styles.perDay, { backgroundColor: i === 0 ? c.soft : theme.background }]}>
                <Text variant="smallBold" color={i === 0 ? c.strong : 'textSecondary'} style={{ fontSize: 11 }}>
                  {MONTHS[month - 1]} · {daysInMonth(year, month)} days
                </Text>
                <Text variant="amount" color={i === 0 ? c.strong : 'text'} style={{ fontSize: 17 }}>
                  {money(dailyCostPerDay(year, month, total))}
                  <Text variant="small" color={i === 0 ? c.strong : 'textSecondary'}>
                    {' '}
                    /day
                  </Text>
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {editing && <Editor key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}

        <View>
          <SectionTitle>Expected expenses</SectionTitle>
          <Card>
            {items.length === 0 && (
              <Text color="textMuted" style={{ padding: 16, textAlign: 'center' }}>
                Add what you usually spend day to day: groceries, fuel, eating out…
              </Text>
            )}
            {items.map((item, i) => (
              <PressableRow
                key={item.id}
                onPress={() => setEditing(item)}
                style={[styles.item, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
                <Text style={{ flex: 1 }}>{item.name}</Text>
                <Text variant="amount">{money(item.amount)}</Text>
                <Icon name="forward" size={14} color={theme.textMuted} />
              </PressableRow>
            ))}
          </Card>
        </View>

        {!editing && <Button label="Add expected expense" kind="dashed" icon="add" onPress={() => setEditing('new')} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Editor({ item, onDone }: { item: ExpectedExpense | null; onDone: () => void }) {
  const theme = useTheme();
  const [name, setName] = useState(item?.name ?? '');
  const [amount, setAmount] = useState<number | null>(item?.amount ?? null);
  const valid = name.trim().length > 0 && amount !== null && amount > 0;

  return (
    <Card style={{ padding: 14, gap: 10 }}>
      <Text variant="bodyBold">{item ? 'Edit expense' : 'New expected expense'}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Name, e.g. Groceries"
        maxLength={100}
        placeholderTextColor={theme.textMuted}
        autoFocus={!item}
        style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
      />
      <MoneyInput value={amount} onChange={setAmount} style={{ height: 44 }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {item && (
          <Button
            label="Delete"
            kind="danger"
            onPress={() =>
              confirmAction('Delete expense', `Remove "${item.name}" from your daily cost?`, 'Delete', () => {
                deleteExpected(item.id);
                onDone();
              })
            }
            style={{ flex: 1 }}
          />
        )}
        <Button label="Cancel" kind="secondary" onPress={onDone} style={{ flex: 1 }} />
        <Button
          label="Save"
          disabled={!valid}
          onPress={() => {
            saveExpected({ id: item?.id, name: name.trim(), amount: amount! });
            onDone();
          }}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  perDay: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 48 },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 15, fontWeight: '600' },
});
