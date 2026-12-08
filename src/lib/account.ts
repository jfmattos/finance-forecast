import { supabase } from '@/lib/supabase';
import { clearLocalData } from '@/sync/sync';

/** Supabase accepts 6; the app asks for a little more */
export const MIN_PASSWORD_LENGTH = 8;

/** null when it worked, otherwise a message to show the person */
type Result = Promise<string | null>;

/** Turns Supabase errors into short, friendly messages */
function message(error: { code?: string; message: string } | null): string | null {
  if (!error) return null;
  switch (error.code) {
    case 'invalid_credentials':
      return 'Wrong email or password.';
    case 'email_not_confirmed':
      return 'Confirm your email first: open the link we sent you, then sign in.';
    case 'user_already_exists':
    case 'email_exists':
      return 'There is already an account with this email. Sign in instead.';
    case 'email_address_invalid':
      return 'That email address doesn’t look right.';
    case 'weak_password':
      return 'Choose a stronger password.';
    case 'same_password':
      return 'The new password must be different from the old one.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Wait a few minutes and try again.';
  }
  // Network failures have no code
  if (/fetch|network/i.test(error.message)) return 'No connection. Check your internet and try again.';
  return error.message;
}

function checkPassword(password: string) {
  return password.length < MIN_PASSWORD_LENGTH ? `Use at least ${MIN_PASSWORD_LENGTH} characters.` : null;
}

export async function signIn(email: string, password: string): Result {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return message(error);
}

/**
 * Creates the account. When the Supabase project asks new users to confirm their email, there
 * is no session yet, and `needsConfirmation` tells the screen to say so.
 */
export async function signUp(email: string, password: string): Promise<{ error: string | null; needsConfirmation: boolean }> {
  const invalid = checkPassword(password);
  if (invalid) return { error: invalid, needsConfirmation: false };
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  return { error: message(error), needsConfirmation: !error && !data.session };
}

/** For a signed-in person */
export async function changePassword(password: string): Result {
  const invalid = checkPassword(password);
  if (invalid) return invalid;
  const { error } = await supabase.auth.updateUser({ password });
  return message(error);
}

/**
 * Signs out of this device only, and removes the account's data from it (it stays in the
 * account). The session is removed locally before the server is told, so it works offline.
 */
export async function signOut() {
  await supabase.auth.signOut({ scope: 'local' });
  clearLocalData();
}
