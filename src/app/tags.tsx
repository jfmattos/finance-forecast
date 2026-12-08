import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Icon, PressableRow, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { removeTagFromEntries, renameTagInEntries, useEntries } from '@/store/entries';
import { addTag, deleteTag, renameTag, useTags } from '@/store/tags';

export default function TagsScreen() {
  const theme = useTheme();
  const tags = useTags();
  const entries = useEntries();
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState('');

  const start = (tag: string | '') => {
    setEditing(tag);
    setText(tag);
  };

  const save = () => {
    const name = text.trim().toLowerCase();
    if (name && editing === '') addTag(name);
    if (name && editing && name !== editing) {
      renameTag(editing, name);
      renameTagInEntries(editing, name);
    }
    setEditing(null);
  };

  const count = (tag: string) => entries.filter((e) => e.tags.includes(tag)).length;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled">
      {editing !== null && (
        <Card style={{ padding: 14, gap: 10 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={save}
            autoFocus
            autoCapitalize="none"
            placeholder="Tag name"
            maxLength={40}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {editing !== '' && (
              <Button
                label="Delete"
                kind="danger"
                style={{ flex: 1 }}
                onPress={() =>
                  confirmAction('Delete tag', `Remove "${editing}" from the tag list and from every entry?`, 'Delete', () => {
                    deleteTag(editing);
                    removeTagFromEntries(editing);
                    setEditing(null);
                  })
                }
              />
            )}
            <Button label="Cancel" kind="secondary" style={{ flex: 1 }} onPress={() => setEditing(null)} />
            <Button label="Save" style={{ flex: 1 }} onPress={save} disabled={!text.trim()} />
          </View>
        </Card>
      )}

      <Card>
        {tags.length === 0 && (
          <Text color="textMuted" style={{ padding: 16, textAlign: 'center' }}>
            No tags yet. Add them here or while adding an entry.
          </Text>
        )}
        {tags.map((tag, i) => (
          <PressableRow key={tag} onPress={() => start(tag)} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.subtle }]}>
            <Text variant="bodyBold" style={{ flex: 1 }}>
              #{tag}
            </Text>
            <Text variant="small" color="textSecondary">
              {count(tag)} {count(tag) === 1 ? 'entry' : 'entries'}
            </Text>
            <Icon name="forward" size={14} color={theme.textMuted} />
          </PressableRow>
        ))}
      </Card>

      {editing === null && <Button label="Add tag" kind="dashed" icon="add" onPress={() => start('')} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, height: 48 },
  input: { height: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 15, fontWeight: '600' },
});
