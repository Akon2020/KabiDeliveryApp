'use client';

import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createDataLayer, toAppError, type AppError, type DataLayer, type Services } from '@/data';
import type { User } from '@/domain';
import { Splash } from '@/components/layout/Splash';
import { browserStorage } from './storage';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Preferences {
  themeMode: ThemeMode;
  textScale: number;
  /** Ville choisie pour le catalogue. */
  cityId: string;
  notifications: Record<string, boolean>;
}

const DEFAULT_PREFERENCES: Preferences = {
  themeMode: 'light',
  textScale: 1,
  cityId: 'kinshasa',
  notifications: { orders: true, messages: true, payments: true, offers: false, email: true },
};
const PREFERENCES_KEY = 'kabi_web_preferences_v1';

interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface AppState {
  layer: DataLayer;
  user: User | null;
  refreshSession: () => Promise<User | null>;
  preferences: Preferences;
  setPreferences: (patch: Partial<Preferences>) => void;
  toasts: Toast[];
  showToast: (message: string, tone?: Toast['tone']) => void;
}

const AppContext = createContext<AppState | null>(null);

function readPreferences(): Preferences {
  try {
    const stored = window.localStorage.getItem(PREFERENCES_KEY);
    return stored
      ? { ...DEFAULT_PREFERENCES, ...(JSON.parse(stored) as Preferences) }
      : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 5_000 }, mutations: { retry: 0 } },
      }),
  );
  const [layer, setLayer] = useState<DataLayer | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const created = await createDataLayer({
        storage: browserStorage,
        config: {
          simulator: {
            enabled: process.env.NEXT_PUBLIC_SIMULATOR !== 'false',
            actAsClients: true,
            // Sur le web, l'administration prend elle-même les décisions de dossier.
            actAsAdmin: false,
          },
        },
      });
      if (cancelled) return;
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
      setPrefs(readPreferences());
      setUser(session?.user ?? null);
      setLayer(created);
    })().catch((error) => console.error('[App] Initialisation impossible', error));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [queryClient]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark =
        preferences.themeMode === 'dark' || (preferences.themeMode === 'system' && media.matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    root.style.setProperty('--text-scale', String(preferences.textScale));
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [preferences.themeMode, preferences.textScale]);

  const setPreferences = useCallback((patch: Partial<Preferences>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const showToast = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await layer?.services.auth.getSession();
    setUser(session?.user ?? null);
    return session?.user ?? null;
  }, [layer]);

  const value = useMemo(
    () => layer && { layer, user, refreshSession, preferences, setPreferences, toasts, showToast },
    [layer, user, refreshSession, preferences, setPreferences, toasts, showToast],
  );

  return (
    <QueryClientProvider client={queryClient}>
      {value ? (
        <AppContext.Provider value={value}>
          {children}
          <div
            aria-live="polite"
            className="no-print pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                role="status"
                className={`rounded-full px-5 py-3 text-sm font-medium text-white shadow-lg ${t.tone === 'error' ? 'bg-danger' : 'bg-navy-900'}`}
              >
                {t.message}
              </div>
            ))}
          </div>
        </AppContext.Provider>
      ) : (
        <Splash />
      )}
    </QueryClientProvider>
  );
}

export function useApp(): AppState {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp doit être utilisé dans Providers');
  return value;
}

export const useServices = (): Services => useApp().layer.services;

const SIGNED_OUT: User = {
  id: '',
  role: 'client',
  firstName: '',
  lastName: '',
  isDemo: true,
  createdAt: '',
};

/** Utilisateur connecté, dans les espaces protégés par un garde. */
export function useUser(): User {
  return useApp().user ?? SIGNED_OUT;
}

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
      if (options.success) showToast(options.success);
      options.onSuccess?.(result, input);
    },
    onError: (error) => {
      if (!options.silent) showToast(error.message, 'error');
    },
  });
}

/** Déconnexion commune aux trois espaces. */
export function useLogout(to = '/') {
  const router = useRouter();
  const { refreshSession } = useApp();
  return useAction((s) => s.auth.logout(), {
    onSuccess: async () => {
      await refreshSession();
      router.replace(to);
    },
  });
}
