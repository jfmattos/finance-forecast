import { useMemo, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, SectionList, StyleSheet, TextInput, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EntryRow } from '@/components/day-entries';
import { Card, Icon, PressableRow, RoundButton, Segmented, Text, TypeChip } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useMoney, useToday } from '@/hooks/use-ledger';
import { typeColors, useTheme } from '@/hooks/use-theme';
import { startingEntry } from '@/lib/balance';
import { addMonths } from '@/lib/dates';
import { EMPTY_FILTER, filterEntries, summarize, type EntryFilter } from '@/lib/filter';
import { dayLabel, longDayLabel, MONTHS_SHORT } from '@/lib/labels';
import { ENTRY_TYPES, type Entry, type EntryType } from '@/lib/types';
import { useEntries } from '@/store/entries';
import { useTags } from '@/store/tags';

type Sheet = 'tags' | 'types' | 'month' | null;

const monthLabel = (month: string) => `${MONTHS_SHORT[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;

/** Every entry, found by description and filtered by tags, type and month, with their total */
export default function EntriesScreen() {
  const theme = useTheme();
  const money = useMoney();
  const entries = useEntries();
  const today = useToday();
  const [filter, setFilter] = useState<EntryFilter>({ ...EMPTY_FILTER, month: today.slice(0, 7) });
  const [sheet, setSheet] = useState<Sheet>(null);
  const set = (change: Partial<EntryFilter>) => setFilter((f) => ({ ...f, ...change }));

  const found = useMemo(() => filterEntries(entries, filter), [entries, filter]);
  const { total, byType } = summarize(found);
  const startId = startingEntry(entries)?.id;
  // How many entries each monthly repeat has, counted once instead of per row
  const seriesCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) if (e.seriesId) counts.set(e.seriesId, (counts.get(e.seriesId) ?? 0) + 1);
    return counts;
  }, [entries]);

  // One section per day, newest first, like a statement
  const sections = useMemo(() => {
    const byDate = new Map<string, Entry[]>();
    for (const e of found) byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]);
    return [...byDate].reverse().map(([date, data]) => ({ date, data }));
  }, [found]);

  const { tags, types, month } = filter;
  const tagsLabel = !tags.length ? 'Tags' : tags.length <= 2 ? tags.map((t) => `#${t}`).join(', ') : `${tags.length} tags`;
  const typesLabel = !types.length ? 'Type' : types.length === 1 ? typeColors(types[0], theme.scheme).label : `${types.length} types`;
  const breakdown = ENTRY_TYPES.filter((t) => byType[t])
    .map((t) => `${typeColors(t, theme.scheme).label} ${money(byType[t] ?? 0)}`)
    .join(' · ');

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <View style={[styles.search, { backgroundColor: theme.element }]}>
        <Icon name="search" size={17} color={theme.textSecondary} />
        <TextInput
          value={filter.query}
          onChangeText={(query) => set({ query })}
          placeholder="Search descriptions"
          placeholderTextColor={theme.textMuted}
          accessibilityLabel="Search descriptions"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <FilterChip label={tagsLabel} on={tags.length > 0} onPress={() => setSheet('tags')} />
        <FilterChip label={typesLabel} on={types.length > 0} onPress={() => setSheet('types')} />
        <FilterChip label={month ? monthLabel(month) : 'All time'} on={false} onPress={() => setSheet('month')} />
      </ScrollView>

      <Card style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <Text variant="section" color="textSecondary">
            {found.length} {found.length === 1 ? 'entry' : 'entries'}
          </Text>
          <Text variant="value" numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
            {money(total)}
          </Text>
        </View>
        {breakdown ? (
          <Text variant="small" color="textSecondary">
            {breakdown}
          </Text>
        ) : null}
      </Card>
    </View>
  );

  return (
    <>
      <SectionList
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={header}
        renderSectionHeader={({ section }) => (
          <Text variant="small" color="textSecondary" style={styles.dayLabel}>
            {(month ? dayLabel(section.date) : longDayLabel(section.date)).toUpperCase()}
          </Text>
        )}
        renderItem={({ item, index, section }) => (
          <View
            style={[
              { backgroundColor: theme.card },
              index === 0 && styles.groupTop,
              index === section.data.length - 1 && styles.groupBottom,
            ]}>
            <EntryRow entry={item} first={index === 0} starting={item.id === startId} repeats={!!item.seriesId && (seriesCount.get(item.seriesId) ?? 0) > 1} />
          </View>
        )}
        ListEmptyComponent={
          <Text color="textMuted" style={{ textAlign: 'center', padding: 24 }}>
            {entries.length ? 'No entries match these filters.' : 'No entries yet.'}
          </Text>
        }
      />

      <TagSheet open={sheet === 'tags'} filter={filter} set={set} onClose={() => setSheet(null)} />
      <TypeSheet open={sheet === 'types'} types={types} onChange={(t) => set({ types: t })} onClose={() => setSheet(null)} />
      <MonthSheet open={sheet === 'month'} month={month} today={today} onChange={(m) => set({ month: m })} onClose={() => setSheet(null)} />
    </>
  );
}

function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  const fg = on ? theme.onAccent : theme.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.chip, { backgroundColor: on ? theme.accent : theme.card }, pressed && { opacity: 0.7 }]}>
      <Text variant="body" color={fg} style={{ fontSize: 14, fontWeight: on ? '700' : '600' }} numberOfLines={1}>
        {label}
      </Text>
      <Icon name="expand" size={12} color={fg} />
    </Pressable>
  );
}

/** A panel that slides up from the bottom, with Clear and Done */
function BottomSheet({ open, title, onClose, onClear, children }: { open: boolean; title: string; onClose: () => void; onClear?: () => void; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // On the web the insets reach React as 0 in the home-screen app; CSS knows the real one
  const bottom = (Platform.OS === 'web' ? { paddingBottom: 'max(24px, env(safe-area-inset-bottom))' } : { paddingBottom: Math.max(insets.bottom, 16) + 8 }) as ViewStyle;
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: theme.overlay }]} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { backgroundColor: theme.background }, bottom]}>
          <View style={[styles.grabber, { backgroundColor: theme.border }]} />
          <View style={styles.sheetHead}>
            <Pressable onPress={onClear} disabled={!onClear} hitSlop={8} style={{ width: 64 }}>
              {onClear && <Text color="textSecondary">Clear</Text>}
            </Pressable>
            <Text variant="heading">{title}</Text>
            <Pressable onPress={onClose} hitSlop={8} style={{ width: 64, alignItems: 'flex-end' }}>
              <Text variant="bodyBold" color="accent">
                Done
              </Text>
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function CheckRow({ label, detail, on, first, onPress, left }: { label: string; detail?: string; on: boolean; first: boolean; onPress: () => void; left?: ReactNode }) {
  const theme = useTheme();
  return (
    <PressableRow
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.checkRow, !first && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
      <View style={[styles.box, on ? { backgroundColor: theme.accent } : { borderWidth: 2, borderColor: theme.border }]}>
        {on && <Icon name="check" size={14} color={theme.onAccent} />}
      </View>
      {left}
      <Text variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </Text>
      {detail ? (
        <Text variant="small" color="textSecondary">
          {detail}
        </Text>
      ) : null}
    </PressableRow>
  );
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function TagSheet({ open, filter, set, onClose }: { open: boolean; filter: EntryFilter; set: (c: Partial<EntryFilter>) => void; onClose: () => void }) {
  const all = useTags();
  const entries = useEntries();
  // Counted within the other filters (month, type, search), so the numbers match the list
  const pool = useMemo(() => filterEntries(entries, { ...filter, tags: [] }), [entries, filter]);
  const count = (tag: string) => pool.filter((e) => e.tags.includes(tag)).length;
  return (
    <BottomSheet open={open} title="Filter by tag" onClose={onClose} onClear={() => set({ tags: [] })}>
      <Segmented
        options={[
          { value: 'any', label: 'Any of them' },
          { value: 'all', label: 'All of them' },
        ]}
        value={filter.match}
        onChange={(match) => set({ match })}
      />
      <Text variant="small" color="textSecondary" style={{ marginHorizontal: 4 }}>
        {filter.match === 'any' ? 'Entries with at least one of the picked tags' : 'Only entries that have every picked tag'}
      </Text>
      <Card style={{ maxHeight: 340 }}>
        <ScrollView>
          {all.length === 0 && (
            <Text color="textMuted" style={{ padding: 16 }}>
              No tags yet. Add them in Menu → Tags or on an entry.
            </Text>
          )}
          {all.map((tag, i) => {
            const n = count(tag);
            return (
              <CheckRow
                key={tag}
                label={`#${tag}`}
                detail={n === 1 ? '1 entry' : `${n} entries`}
                on={filter.tags.includes(tag)}
                first={i === 0}
                onPress={() => set({ tags: toggle(filter.tags, tag) })}
              />
            );
          })}
        </ScrollView>
      </Card>
    </BottomSheet>
  );
}

function TypeSheet({ open, types, onChange, onClose }: { open: boolean; types: EntryType[]; onChange: (t: EntryType[]) => void; onClose: () => void }) {
  const theme = useTheme();
  return (
    <BottomSheet open={open} title="Filter by type" onClose={onClose} onClear={() => onChange([])}>
      <Card>
        {ENTRY_TYPES.map((t, i) => (
          <CheckRow
            key={t}
            label={typeColors(t, theme.scheme).label}
            left={<TypeChip type={t} size={28} />}
            on={types.includes(t)}
            first={i === 0}
            onPress={() => onChange(toggle(types, t))}
          />
        ))}
      </Card>
    </BottomSheet>
  );
}

function MonthSheet({ open, month, today, onChange, onClose }: { open: boolean; month: string | null; today: string; onChange: (m: string | null) => void; onClose: () => void }) {
  const theme = useTheme();
  // The month the stepper shows, kept while "All time" is on so switching back returns to it
  const [shown, setShown] = useState(month ?? today.slice(0, 7));
  const step = (n: number) => {
    const next = addMonths(`${shown}-01`, n).slice(0, 7);
    setShown(next);
    onChange(next);
  };
  return (
    <BottomSheet open={open} title="Period" onClose={onClose}>
      <Segmented
        options={[
          { value: 'month', label: 'One month' },
          { value: 'all', label: 'All time' },
        ]}
        value={month ? 'month' : 'all'}
        onChange={(v) => onChange(v === 'all' ? null : shown)}
      />
      {month && (
        <View style={[styles.stepper, { backgroundColor: theme.card }]}>
          <RoundButton icon="back" label="Previous month" onPress={() => step(-1)} />
          <Text variant="heading">{monthLabel(shown)}</Text>
          <RoundButton icon="forward" label="Next month" onPress={() => step(1)} />
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.four, paddingTop: 8, paddingBottom: 32 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12, height: 40 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 16, height: 40 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 17 },
  dayLabel: { marginTop: 14, marginBottom: 6, marginLeft: 4, letterSpacing: 0.4 },
  groupTop: { borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden' },
  groupBottom: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, overflow: 'hidden' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: Spacing.four, paddingTop: 8, gap: 12 },
  grabber: { width: 36, height: 5, borderRadius: 3, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 32 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, height: 50 },
  box: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, padding: 12 },
});
