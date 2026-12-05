import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert, Platform, useColorScheme } from 'react-native';
import { createDataLayer, toAppError, type AppError, type DataLayer, type Services } from '@/data';
import type { User } from '@/domain';
import { darkTheme, lightTheme, ThemeContext, type ThemeMode } from './theme';

/* Préférences de l'appareil */

export interface Preferences {
  onboarded: boolean;
  themeMode: ThemeMode;
  textScale: number;
  notifications: Record<string, boolean>;
  biometricUnlock: boolean;
  biometricPayments: boolean;
  lockAfterMinutes: 0 | 5 | 60;
  recentSearches: string[];
}

const DEFAULT_PREFERENCES: Preferences = {
  onboarded: false,
  themeMode: 'system',
  textScale: 1,
  notifications: {
    orders: true,
    messages: true,
    payments: true,
    push: true,
    sms: true,
    quiet: true,
  },
  biometricUnlock: false,
  biometricPayments: false,
  lockAfterMinutes: 5,
  recentSearches: [],
};
const PREFERENCES_KEY = 'kabi_preferences_v1';

interface AppState {
  layer: DataLayer;
  user: User | null;
  /** Recharge la session après une connexion ou une déconnexion. */
  refreshSession: () => Promise<User | null>;
  preferences: Preferences;
  setPreferences: (patch: Partial<Preferences>) => void;
  toast: string | null;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppState | null>(null);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5_000 }, mutations: { retry: 0 } },
});

export function AppProvider({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
}) {
  const [layer, setLayer] = useState<DataLayer | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const system = useColorScheme();

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const stored = await AsyncStorage.getItem(PREFERENCES_KEY).catch(() => null);
      const created = await createDataLayer({
        storage: AsyncStorage,
        config: {
          simulator: {
            enabled: process.env.EXPO_PUBLIC_SIMULATOR !== 'false',
            actAsClients: true,
            actAsAdmin: true,
          },
        },
      });
      if (cancelled) return;
      if (stored) setPrefs({ ...DEFAULT_PREFERENCES, ...(JSON.parse(stored) as Preferences) });
      const session = await created.services.auth.getSession();
      created.mock?.simulator.start();
      const unsubscribe = created.mock?.subscribe((db) => {
        setUser(db.users.find((u) => u.id === db.sessionUserId) ?? null);
        void queryClient.invalidateQueries();
      });
      stop = () => {
        created.mock?.simulator.stop();
        unsubscribe?.();
      };
      setUser(session?.user ?? null);
      setLayer(created);
    })().catch((error) => console.error('[App] Initialisation impossible', error));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  const setPreferences = useCallback((patch: Partial<Preferences>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await layer?.services.auth.getSession();
    setUser(session?.user ?? null);
    return session?.user ?? null;
  }, [layer]);

  const mode = preferences.themeMode === 'system' ? system : preferences.themeMode;
  const themeValue = useMemo(
    () => ({
      theme: mode === 'dark' ? darkTheme : lightTheme,
      textScale: preferences.textScale,
    }),
    [mode, preferences.textScale],
  );

  const value = useMemo(
    () => layer && { layer, user, refreshSession, preferences, setPreferences, toast, showToast },
    [layer, user, refreshSession, preferences, setPreferences, toast, showToast],
  );

  return (
    <ThemeContext.Provider value={themeValue}>
      <QueryClientProvider client={queryClient}>
        {value ? <AppContext.Provider value={value}>{children}</AppContext.Provider> : fallback}
      </QueryClientProvider>
    </ThemeContext.Provider>
  );
}

export function useApp(): AppState {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp doit être utilisé dans AppProvider');
  return value;
}

export const useServices = (): Services => useApp().layer.services;

/** Utilisateur connecté. A utiliser uniquement dans les écrans protégés. */
export function useUser(): User {
  const { user } = useApp();
  return user ?? SIGNED_OUT;
}

const SIGNED_OUT: User = {
  id: '',
  role: 'client',
  firstName: '',
  lastName: '',
  isDemo: true,
  createdAt: '',
};

/** Lecture de données : rafraîchie à chaque changement de la source. */
export function useData<T>(
  key: readonly unknown[],
  read: (services: Services) => Promise<T>,
  enabled = true,
): UseQueryResult<T, AppError> {
  const { layer, user } = useApp();
  return useQuery<T, AppError>({
    queryKey: [user?.id ?? 'anonymous', ...key],
    queryFn: async () => {
      try {
        return await read(layer.services);
      } catch (error) {
        throw toAppError(error);
      }
    },
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** Écriture : affiche l'erreur normalisée, retour haptique en cas de succès. */
export function useAction<I, O>(
  run: (services: Services, input: I) => Promise<O>,
  options: { onSuccess?: (result: O, input: I) => void; success?: string; silent?: boolean } = {},
) {
  const { layer, showToast } = useApp();
  return useMutation<O, AppError, I>({
    mutationFn: async (input) => {
      try {
        return await run(layer.services, input);
      } catch (error) {
        throw toAppError(error);
      }
    },
    onSuccess: (result, input) => {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      if (options.success) showToast(options.success);
      options.onSuccess?.(result, input);
    },
    onError: (error) => {
      if (!options.silent) showToast(error.message);
    },
  });
}

/* Navigation : un seul point de conversion vers les routes typées. */
export const go = (path: string) => router.push(path as Href);
export const replace = (path: string) => router.replace(path as Href);
export const back = (fallback = '/') =>
  router.canGoBack() ? router.back() : router.replace(fallback as Href);

/** Vide la pile puis ouvre l'espace de l'utilisateur. */
export function openSpace(path: string) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(path as Href);
}

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Retour', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
