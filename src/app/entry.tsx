import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatePickerGrid } from '@/components/month-grid';
import { Button, Card, Icon, RoundButton, Segmented, Text, TypeChip } from '@/components/ui';
import { SwipePager } from '@/components/swipe-pager';
import { Spacing } from '@/constants/theme';
import { useCurrency, useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { signOf, startingEntry } from '@/lib/balance';
import { askScope, confirmAction } from '@/lib/confirm';
import { addMonths, parts } from '@/lib/dates';
import { longDayLabel, MONTHS } from '@/lib/labels';
import { formatPlain, parseMoney } from '@/lib/money';
import { ENTRY_TYPES, type EntryType } from '@/lib/types';
import { addEntry, deleteEntry, seriesSize, updateEntry, useEntries } from '@/store/entries';
import { addTag, useTags } from '@/store/tags';

/** Adds an entry, or edits one when opened with `?id=`. `?date=` preselects the day. */
export default function EntryScreen() {
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const entries = useEntries();
  const existing = params.id ? entries.find((e) => e.id === params.id) : undefined;
  const todayDate = useToday();
  const currency = useCurrency();
  const money = useMoney();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const allTags = useTags();

  const [amountText, setAmountText] = useState(existing ? formatPlain(existing.amount, currency) : '');
  const [type, setType] = useState<EntryType>(existing?.type ?? 'expense');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date, setDate] = useState(existing?.date ?? params.date ?? todayDate);
  const [pickingDate, setPickingDate] = useState(false);
  const [pickerMonth, setPickerMonth] = useState(() => parts(date));
  const [repeats, setRepeats] = useState(false);
  const [count, setCount] = useState(12);
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [newTag, setNewTag] = useState<string | null>(null);

  const amount = parseMoney(amountText);
  const valid = amount !== null && amount > 0;
  const c = typeColors(type, theme.scheme);
  const isFirst = !existing ? entries.length === 0 : startingEntry(entries)?.id === existing.id;
  const inSeries = !!existing && seriesSize(existing, entries) > 1;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const save = () => {
    if (!valid) return;
    const input = { type, amount, description: description.trim(), date, tags };
    if (!existing) {
      addEntry(input, repeats ? count : 1);
      close();
    } else if (inSeries) {
      askScope('Save changes', (scope) => {
        updateEntry(existing.id, input, scope);
        close();
      });
    } else {
      updateEntry(existing.id, input);
      close();
    }
  };

  const remove = () => {
    if (!existing) return;
    if (inSeries) {
      askScope(
        'Delete entry',
        (scope) => {
          deleteEntry(existing.id, scope);
          close();
        },
        true,
      );
    } else {
      confirmAction('Delete entry', "This can't be undone.", 'Delete', () => {
        deleteEntry(existing.id);
        close();
      });
    }
  };

  const shiftPicker = (n: number) => {
    const next = parts(addMonths(`${pickerMonth.year}-${String(pickerMonth.month).padStart(2, '0')}-01`, n));
    setPickerMonth(next);
  };

  const commitTag = () => {
    const tag = (newTag ?? '').trim().toLowerCase();
    if (tag) {
      addTag(tag);
      if (!tags.includes(tag)) setTags([...tags, tag]);
    }
    setNewTag(null);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? insets.top + 8 : 16 }]}>
        <Pressable onPress={close} hitSlop={8} style={styles.headerSide}>
          <Text color="textSecondary" variant="bodyBold">
            Cancel
          </Text>
        </Pressable>
        <Text variant="heading">{existing ? 'Edit entry' : 'New entry'}</Text>
        <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>
          <Pressable
            onPress={save}
            disabled={!valid}
            style={[styles.save, { backgroundColor: c.strong, opacity: valid ? 1 : 0.4 }]}>
            <Text color={theme.scheme === 'dark' ? '#0E1014' : '#FFFFFF'} variant="bodyBold">
              Save
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <Card style={styles.amountCard}>
          <Text variant="smallBold" color="textSecondary">
            Amount
          </Text>
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            placeholder={formatPlain(0, currency)}
            placeholderTextColor={theme.textMuted}
            keyboardType="decimal-pad"
            autoFocus={!existing}
            style={[styles.amountInput, { color: theme.text }]}
          />
          {valid && (
            <View style={[styles.signHint, { backgroundColor: c.soft }]}>
              <Text variant="smallBold" color={c.strong}>
                {c.label} · {signOf(type) > 0 ? '+' : ''}
                {money(signOf(type) * amount)} {signOf(type) > 0 ? 'to' : 'from'} your balance
              </Text>
            </View>
          )}
          {isFirst && (
            <Text variant="small" color="textMuted" style={{ textAlign: 'center', marginTop: 6 }}>
              Your first entry is your starting balance
            </Text>
          )}
        </Card>

        <Field label="Type">
          <View style={styles.types}>
            {ENTRY_TYPES.map((t) => {
              const tc = typeColors(t, theme.scheme);
              const on = t === type;
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  accessibilityState={{ selected: on }}
                  style={[styles.type, { backgroundColor: on ? tc.soft : theme.card, borderColor: on ? tc.strong : 'transparent' }]}>
                  <TypeChip type={t} size={26} />
                  <Text variant="small" color={on ? tc.strong : 'textSecondary'} style={{ fontSize: 10, textAlign: 'center' }} numberOfLines={1}>
                    {tc.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field label="Description">
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Phone plan"
            maxLength={200}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.card, color: theme.text }]}
          />
        </Field>

        <Field label="Date">
          <Pressable onPress={() => setPickingDate(!pickingDate)} style={[styles.input, styles.inputRow, { backgroundColor: theme.card }]}>
            <Text variant="bodyBold">{longDayLabel(date)}</Text>
            <Icon name="calendar" size={18} color={theme.textSecondary} />
          </Pressable>
          {pickingDate && (
            <SwipePager
              page={pickerMonth.year * 12 + pickerMonth.month}
              onPrevious={() => shiftPicker(-1)}
              onNext={() => shiftPicker(1)}>
              <Card style={{ padding: 12, marginTop: 8, gap: 8 }}>
                <View style={styles.inputRow}>
                  <RoundButton icon="back" label="Previous month" onPress={() => shiftPicker(-1)} />
                  <Text variant="bodyBold">
                    {MONTHS[pickerMonth.month - 1]} {pickerMonth.year}
                  </Text>
                  <RoundButton icon="forward" label="Next month" onPress={() => shiftPicker(1)} />
                </View>
                <DatePickerGrid
                  year={pickerMonth.year}
                  month={pickerMonth.month}
                  selected={date}
                  onSelect={(d) => {
                    setDate(d);
                    setPickingDate(false);
                  }}
                  colors={{ text: theme.text, muted: theme.textMuted, accent: theme.accent, onAccent: theme.onAccent }}
                />
              </Card>
            </SwipePager>
          )}
        </Field>

        {!existing && (
          <Field label="Repeat">
            <Segmented
              options={[
                { value: 'no', label: "Doesn't repeat" },
                { value: 'yes', label: 'Every month' },
              ]}
              value={repeats ? 'yes' : 'no'}
              onChange={(v) => setRepeats(v === 'yes')}
            />
            {repeats && (
              <>
                <View style={[styles.input, styles.inputRow, { backgroundColor: theme.card, marginTop: 8 }]}>
                  <Text>Repetitions</Text>
                  <View style={styles.stepper}>
                    <RoundButton icon="remove" label="Fewer" onPress={() => setCount(Math.max(2, count - 1))} />
                    <Text variant="bodyBold" style={{ minWidth: 26, textAlign: 'center' }}>
                      {count}
                    </Text>
                    <RoundButton icon="add" label="More" onPress={() => setCount(Math.min(120, count + 1))} />
                  </View>
                </View>
                <Text variant="small" color="textMuted" style={{ marginTop: 6, marginLeft: 2 }}>
                  {longDayLabel(date).replace(/^\w+, /, '')} → {longDayLabel(addMonths(date, count - 1)).replace(/^\w+, /, '')}
                </Text>
              </>
            )}
          </Field>
        )}

        <Field label="Tags">
          <View style={styles.tags}>
            {allTags.map((t) => {
              const on = tags.includes(t);
              return (
                <Pressable
                  key={t}
                  onPress={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])}
                  style={[styles.tag, { backgroundColor: on ? theme.accentSoft : theme.card }]}>
                  <Text variant="smallBold" color={on ? 'accentText' : 'textSecondary'} style={{ fontSize: 13 }}>
                    {t}
                  </Text>
                </Pressable>
              );
            })}
            {newTag === null ? (
              <Pressable onPress={() => setNewTag('')} style={[styles.tag, styles.addTag, { borderColor: theme.border }]}>
                <Text variant="smallBold" color="textSecondary" style={{ fontSize: 13 }}>
                  + Add tag
                </Text>
              </Pressable>
            ) : (
              <TextInput
                value={newTag}
                onChangeText={setNewTag}
                onSubmitEditing={commitTag}
                onBlur={commitTag}
                autoFocus
                autoCapitalize="none"
                placeholder="new tag"
                maxLength={40}
                placeholderTextColor={theme.textMuted}
                style={[styles.tag, { backgroundColor: theme.card, color: theme.text, minWidth: 100 }]}
              />
            )}
          </View>
        </Field>

        {existing && <Button label="Delete entry" kind="danger" icon="trash" onPress={remove} style={{ marginTop: 8 }} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Text variant="smallBold" color="textSecondary" style={{ marginLeft: 2, marginBottom: 6 }}>
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.four, paddingBottom: 8 },
  headerSide: { width: 80 },
  save: { height: 34, paddingHorizontal: 16, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.four, gap: 16 },
  amountCard: { padding: 16, alignItems: 'center' },
  amountInput: { fontSize: 38, fontWeight: '800', textAlign: 'center', minWidth: 200, paddingVertical: 4, fontVariant: ['tabular-nums'] },
  signHint: { marginTop: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  types: { flexDirection: 'row', gap: 6 },
  type: { flex: 1, height: 62, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2 },
  input: { height: 48, borderRadius: 14, paddingHorizontal: 14, fontSize: 15, fontWeight: '700' },
  inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', fontSize: 13, fontWeight: '700' },
  addTag: { borderWidth: 1.5, borderStyle: 'dashed' },
});
