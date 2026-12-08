import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, Icon, Text } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MIN_PASSWORD_LENGTH, signIn, signUp } from '@/lib/account';

/** One screen, three steps: the person moves between them with the link under the form */
type Mode = 'sign-in' | 'sign-up' | 'confirm';

const COPY: Record<Mode, { title: string; detail: string; action: string }> = {
  'sign-in': {
    title: 'Welcome back',
    detail: 'Sign in to see your forecast.',
    action: 'Sign in',
  },
  'sign-up': {
    title: 'Create your account',
    detail: 'Your entries are saved to your account, so you never lose them.',
    action: 'Create account',
  },
  confirm: {
    title: 'Check your email',
    detail: 'Open the link we sent to confirm your account, then sign in here.',
    action: 'Sign in',
  },
};

export default function SignInScreen() {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[mode];
  const ready = email.trim().length > 0 && password.length > 0;

  function switchTo(next: Mode) {
    setMode(next);
    setError(null);
    if (next !== 'confirm') setPassword('');
  }

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    // On success the auth store sees the new session and the app opens on its own
    if (mode === 'sign-up') {
      const result = await signUp(email, password);
      setError(result.error);
      if (result.needsConfirmation) switchTo('confirm');
    } else {
      setError(await signIn(email, password));
    }
    setBusy(false);
  }

  const field: Partial<TextInputProps> = {
    placeholderTextColor: theme.textMuted,
    editable: !busy,
    style: [styles.input, { backgroundColor: theme.card, color: theme.text }],
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={[styles.logo, { backgroundColor: theme.accent }]}>
            <Icon name="calendar" size={34} color={theme.onAccent} />
          </View>
          <View style={{ gap: Spacing.two }}>
            <Text variant="title" style={styles.center}>
              {copy.title}
            </Text>
            <Text color="textSecondary" style={styles.center}>
              {copy.detail}
            </Text>
          </View>

          <View style={{ gap: Spacing.two }}>
            <TextInput
              {...field}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <TextInput
              {...field}
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'sign-up' ? 'New password' : 'Password'}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              textContentType={mode === 'sign-up' ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {mode === 'sign-up' && (
              <Text variant="small" color="textSecondary">
                At least {MIN_PASSWORD_LENGTH} characters.
              </Text>
            )}
            {error && (
              <Card style={[styles.error, { backgroundColor: theme.card }]}>
                <Text variant="small" color={theme.negative}>
                  {error}
                </Text>
              </Card>
            )}

            <Pressable
              onPress={submit}
              disabled={!ready || busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primary,
                { backgroundColor: theme.accent },
                (!ready || busy) && { opacity: 0.4 },
                pressed && { opacity: 0.75 },
              ]}>
              {busy ? (
                <ActivityIndicator color={theme.onAccent} />
              ) : (
                <Text variant="bodyBold" color={theme.onAccent}>
                  {copy.action}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={{ alignItems: 'center' }}>
            {mode === 'sign-up' ? (
              <Link label="I already have an account" onPress={() => switchTo('sign-in')} />
            ) : (
              <Link label="Create an account" onPress={() => switchTo('sign-up')} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => pressed && { opacity: 0.6 }}>
      <Text variant="bodyBold" color="accent">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.five,
    padding: Spacing.four,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  logo: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  center: { textAlign: 'center' },
  input: { fontSize: 17, paddingHorizontal: Spacing.four, paddingVertical: 14, borderRadius: Radius.medium },
  error: { padding: 12 },
  primary: { marginTop: Spacing.two, minHeight: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
