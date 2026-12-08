import { Alert, Platform } from 'react-native';

/** Asks before something that can't be undone; runs `onConfirm` only if the person agrees */
export function confirmAction(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

/**
 * For an entry that repeats: asks whether a change applies to this entry only or to it and the
 * following ones. Cancelling calls nothing.
 */
export function askScope(title: string, onChoose: (scope: 'one' | 'following') => void, destructive = false) {
  if (Platform.OS === 'web') {
    // The browser only offers OK / Cancel: OK applies to the following entries too
    const following = window.confirm(`${title}\n\nOK: this and the following entries\nCancel: only this entry`);
    onChoose(following ? 'following' : 'one');
    return;
  }
  Alert.alert(title, 'This entry repeats every month.', [
    { text: 'Only this entry', style: destructive ? 'destructive' : 'default', onPress: () => onChoose('one') },
    { text: 'This and the following', style: destructive ? 'destructive' : 'default', onPress: () => onChoose('following') },
    { text: 'Cancel', style: 'cancel' },
  ]);
}
