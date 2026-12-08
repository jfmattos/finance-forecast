import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { useSettings } from '@/store/settings';

export default function RootLayout() {
  const theme = useTheme();
  const { appearance } = useSettings();

  useEffect(() => {
    // Makes native parts (sheets, alerts, the keyboard) follow the Appearance setting too
    if (Platform.OS !== 'web') Appearance.setColorScheme(appearance === 'auto' ? 'unspecified' : appearance);
  }, [appearance]);

  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: theme.background, card: theme.background, primary: theme.accent, text: theme.text },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShadowVisible: false, headerTintColor: theme.accent, headerTitleStyle: { color: theme.text } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Standard modals, not formSheets: scrolling inside a formSheet didn't work on iOS */}
        <Stack.Screen name="day/[date]" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="entry" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="daily-cost" options={{ title: 'Daily cost', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="savings" options={{ title: 'Savings', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="tags" options={{ title: 'Tags', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="currency" options={{ title: 'Currency', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="balance-range" options={{ title: 'Balance range', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="appearance" options={{ title: 'Appearance', headerBackTitle: 'Menu' }} />
        <Stack.Screen name="year/[card]" options={{ title: '', headerBackTitle: 'Totals' }} />
      </Stack>
    </ThemeProvider>
  );
}
