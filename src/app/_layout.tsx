import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, Platform } from 'react-native';

import { FONT_FILES, fontFamily } from '@/constants/fonts';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import { startSync } from '@/sync/sync';

// Keep the splash screen up until the fonts and the saved session are ready
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const { appearance } = useSettings();
  const { status } = useAuth();
  // Bundled with the app, so this is quick and works offline; if it ever fails, the system font is used
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const ready = (fontsLoaded || !!fontError) && status !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    // Makes native parts (sheets, alerts, the keyboard) follow the Appearance setting too
    if (Platform.OS !== 'web') Appearance.setColorScheme(appearance === 'auto' ? 'unspecified' : appearance);
  }, [appearance]);

  // Uploads and downloads changes in the background; screens keep reading and writing the local stores
  useEffect(() => startSync(), []);

  const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: theme.background, card: theme.background, primary: theme.accent, text: theme.text },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      {/* Wait for the saved session before choosing, so a signed-in person never sees sign-in flash */}
      {ready && (
        <Stack screenOptions={{ headerShadowVisible: false, headerTintColor: theme.accent, headerTitleStyle: { color: theme.text, fontFamily: fontFamily('700') }, headerBackTitleStyle: { fontFamily: fontFamily('600') } }}>
          {/* Login is required: every screen but sign-in needs a session, and flipping a guard sends
              the person to the other group, clearing the history behind them */}
          <Stack.Protected guard={status === 'signed-in'}>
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
            <Stack.Screen name="account" options={{ title: 'Account', headerBackTitle: 'Menu' }} />
            <Stack.Screen name="year/[card]" options={{ title: '', headerBackTitle: 'Totals' }} />
          </Stack.Protected>
          <Stack.Protected guard={status === 'signed-out'}>
            <Stack.Screen name="sign-in" options={{ headerShown: false, animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
      )}
    </ThemeProvider>
  );
}
