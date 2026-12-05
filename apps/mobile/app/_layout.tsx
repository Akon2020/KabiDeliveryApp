import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ErrorBoundary from '@/components/ErrorBoundary';
import { LockScreen } from '@/components/LockScreen';
import { Splash } from '@/components/Splash';
import { ToastHost } from '@/components/ui';
import { AppProvider, replace, useApp, useData } from '@/lib/app';
import { notifyDevice } from '@/lib/device';
import { useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Écrans accessibles sans compte. */
const PUBLIC_ROUTES = ['/', '/onboarding', '/role-select', '/login', '/otp', '/register', '/terms'];

function SessionGuard() {
  const { user } = useApp();
  const path = usePathname();
  const isPublic = PUBLIC_ROUTES.some((r) => path === r || (r !== '/' && path.startsWith(`${r}/`)));
  useEffect(() => {
    if (!user && !isPublic) replace('/login');
  }, [user, isPublic]);
  return null;
}

/** Relaie les nouvelles notifications sur l'appareil, selon les réglages. */
function NotificationRelay() {
  const { user, preferences } = useApp();
  const { data } = useData(['notifications'], (s) => s.notifications.listMine(), !!user);
  const last = useRef<{ userId: string; id?: string } | null>(null);
  const newest = data?.results[0];
  useEffect(() => {
    if (!user || !data) return;
    const isNew = last.current?.userId === user.id && newest && last.current.id !== newest.id;
    last.current = { userId: user.id, id: newest?.id };
    if (isNew && preferences.notifications.push) void notifyDevice(newest.title, newest.body);
  }, [user, data, newest, preferences.notifications.push]);
  return null;
}

function Root() {
  const theme = useTheme();
  const { user, preferences } = useApp();
  const [locked, setLocked] = useState(preferences.biometricUnlock && !!user);
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt.current = Date.now();
      if (state !== 'active' || !leftAt.current) return;
      const away = Date.now() - leftAt.current;
      leftAt.current = null;
      if (preferences.biometricUnlock && user && away >= preferences.lockAfterMinutes * 60_000) {
        setLocked(true);
      }
    });
    return () => subscription.remove();
  }, [preferences.biometricUnlock, preferences.lockAfterMinutes, user]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
      <SessionGuard />
      <NotificationRelay />
      {locked && user ? <LockScreen onUnlock={() => setLocked(false)} /> : null}
      <ToastHost />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AppProvider fallback={<Splash />}>
          <Root />
        </AppProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
