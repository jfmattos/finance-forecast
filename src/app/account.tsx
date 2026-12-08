import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, IconChip, SectionTitle, Text } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { changePassword, MIN_PASSWORD_LENGTH, signOut } from '@/lib/account';
import { confirmAction } from '@/lib/confirm';
import { useAuth } from '@/store/auth';
import { usePendingCount } from '@/sync/outbox';
import { useSyncStatus } from '@/sync/sync';

/** Who is signed in, a new password, and signing out */
export default function AccountScreen() {
  const theme = useTheme();
  const { email } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const pending = usePendingCount();
  const sync = useSyncStatus();
  const waiting = `${pending} ${pending === 1 ? 'change' : 'changes'}`;
  const syncText = sync.syncing
    ? 'Syncing…'
    : pending > 0
      ? `${waiting} waiting to sync${sync.error ? ` · ${sync.error}` : ''}`
      : sync.lastSyncedAt
        ? 'Everything is synced'
        : sync.error ?? 'Not synced yet';

  async function savePassword() {
    if (!password || busy) return;
    setBusy(true);
    const failed = await changePassword(password);
    setNote(failed ? { text: failed, ok: false } : { text: 'Password changed.', ok: true });
    if (!failed) setPassword('');
    setBusy(false);
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled">
      <Card style={styles.who}>
        <IconChip name="person" soft={theme.accentSoft} strong={theme.accent} />
        <View style={{ flex: 1 }}>
          <Text variant="smallBold" color="textSecondary">
            Signed in as
          </Text>
          <Text variant="bodyBold" numberOfLines={1}>
            {email}
          </Text>
        </View>
      </Card>

      <Card style={styles.who}>
        <IconChip name="cloud" soft={theme.subtle} strong={pending > 0 || sync.error ? theme.textSecondary : theme.accent} />
        <View style={{ flex: 1 }}>
          <Text variant="smallBold" color="textSecondary">
            Sync
          </Text>
          <Text variant="bodyBold">{syncText}</Text>
        </View>
      </Card>

      <View>
        <SectionTitle>Change password</SectionTitle>
        <Card style={{ padding: 12, gap: 10 }}>
          <TextInput
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setNote(null);
            }}
            placeholder="New password"
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!busy}
            onSubmitEditing={savePassword}
            style={[styles.input, { backgroundColor: theme.subtle, color: theme.text }]}
          />
          <Text variant="small" color={note ? (note.ok ? 'accent' : theme.negative) : 'textSecondary'}>
            {note?.text ?? `At least ${MIN_PASSWORD_LENGTH} characters.`}
          </Text>
          <Button label="Save password" onPress={savePassword} disabled={!password || busy} />
        </Card>
      </View>

      <Button
        label="Sign out"
        kind="danger"
        onPress={() =>
          confirmAction(
            'Sign out?',
            pending > 0
              ? `${waiting} haven't reached your account yet and will be lost. Connect to the internet and wait for them to sync first.`
              : 'Your data stays in your account and comes back when you sign in again.',
            'Sign out',
            signOut,
          )
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.four, gap: 18, paddingBottom: 40 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  input: { fontSize: 16, paddingHorizontal: 14, paddingVertical: 12, borderRadius: Radius.small },
});
