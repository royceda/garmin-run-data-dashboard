import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  Activity,
  ApiStatus,
  DataSource,
  PlanSession,
  ToastMessage,
} from '../types';
import { ApiError, fetchApiStatus, fetchGarminActivities } from '../lib/api';
import { DEMO_PROFILE, buildDemoActivities, buildDemoPlan } from '../lib/demoData';
import { clamp } from '../lib/format';
import { MAX_WEEKLY_GOAL, MIN_WEEKLY_GOAL } from '../lib/runMeta';
import { useI18n } from '../i18n';

const STORAGE_KEYS = {
  goal: 'stride.goalKm',
  name: 'stride.runnerName',
  favorites: 'stride.favorites',
  onboarding: 'stride.onboardingDismissed',
  forceDemo: 'stride.forceDemo',
} as const;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private browsing or full storage: settings simply won't persist.
  }
}

function readGoal(): number {
  const raw = readStorage(STORAGE_KEYS.goal);
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed)
    ? clamp(parsed, MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL)
    : DEMO_PROFILE.weeklyGoalKm;
}

function readName(fallback: string): string {
  const raw = readStorage(STORAGE_KEYS.name);
  return raw && raw.trim().length > 0 ? raw.trim().slice(0, 40) : fallback;
}

function readFavorites(): string[] {
  const raw = readStorage(STORAGE_KEYS.favorites);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function readBoolean(key: string): boolean {
  return readStorage(key) === '1';
}

export type DataModeReason =
  | 'loading'
  | 'live'
  | 'demo-no-keys'
  | 'demo-forced'
  | 'demo-no-activities'
  | 'demo-api-error'
  | 'demo-auth-error'
  | 'demo-server-offline'
  | 'demo-server-error';

interface LoadOutcome {
  source: DataSource;
  error?: 'auth' | 'sync';
}

interface AppContextValue {
  activities: Activity[];
  source: DataSource;
  loading: boolean;
  refreshing: boolean;
  lastSync: Date | null;
  apiReachable: boolean | null;
  apiStatus: ApiStatus | null;
  modeReason: DataModeReason;
  modeMessage: string;
  goalKm: number;
  setGoalKm: (value: number) => void;
  runnerName: string;
  setRunnerName: (value: string) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  forceDemo: boolean;
  setForceDemo: (value: boolean) => void;
  onboardingDismissed: boolean;
  dismissOnboarding: () => void;
  restoreOnboarding: () => void;
  resetPreferences: () => void;
  demoPlan: PlanSession[];
  helpOpen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
  toast: ToastMessage | null;
  notify: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { lang, t } = useI18n();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [source, setSource] = useState<DataSource>('demo');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null);
  const [modeReason, setModeReason] = useState<DataModeReason>('loading');
  const [demoPlan, setDemoPlan] = useState<PlanSession[]>(() => buildDemoPlan(new Date()));

  const [goalKm, setGoalKmState] = useState<number>(() => readGoal());
  const [runnerName, setRunnerNameState] = useState<string>(() => readName(DEMO_PROFILE.name));
  const [favorites, setFavorites] = useState<string[]>(() => readFavorites());
  const [forceDemo, setForceDemoState] = useState<boolean>(() => readBoolean(STORAGE_KEYS.forceDemo));
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() =>
    readBoolean(STORAGE_KEYS.onboarding),
  );

  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadSeq = useRef(0);
  const toastTimer = useRef<number | null>(null);
  const toastId = useRef(0);
  const sourceRef = useRef<DataSource>('demo');
  sourceRef.current = source;

  const dismissToast = useCallback(() => {
    if (toastTimer.current != null) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
    setToast(null);
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      if (toastTimer.current != null) window.clearTimeout(toastTimer.current);
      toastId.current += 1;
      setToast({ id: toastId.current, message, tone });
      toastTimer.current = window.setTimeout(() => {
        setToast(null);
        toastTimer.current = null;
      }, 3800);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current != null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const loadData = useCallback(
    async (force: boolean): Promise<LoadOutcome | null> => {
      const seq = loadSeq.current + 1;
      loadSeq.current = seq;
      setLoading(true);

      const reference = new Date();
      const demoOutcome = (reason: DataModeReason, error?: LoadOutcome['error']): LoadOutcome => {
        if (seq === loadSeq.current) {
          setActivities(buildDemoActivities(reference));
          setSource('demo');
          setModeReason(reason);
          setDemoPlan(buildDemoPlan(reference));
          setLastSync(new Date());
          setLoading(false);
        }
        return error ? { source: 'demo', error } : { source: 'demo' };
      };

      // 1. Ask the local API whether Garmin credentials are active.
      let status: ApiStatus | null = null;
      let reachable = false;
      try {
        status = await fetchApiStatus();
        reachable = true;
      } catch {
        reachable = false;
      }
      if (seq !== loadSeq.current) return null;

      setApiReachable(reachable);
      setApiStatus(status);

      // 2. Live mode when Garmin is configured and the user hasn't forced demo.
      if (reachable && status?.configured && !forceDemo) {
        try {
          const liveRuns = await fetchGarminActivities(force);
          if (seq !== loadSeq.current) return null;
          if (liveRuns.length > 0) {
            setActivities(liveRuns);
            setSource('garmin');
            setModeReason('live');
            setLastSync(new Date());
            setLoading(false);
            return { source: 'garmin' };
          }
          return demoOutcome('demo-no-activities');
        } catch (error) {
          const authError = error instanceof ApiError && error.code === 'garmin_auth_failed';
          if (authError) {
            // Refresh the status panel so the server's explanation (lastError) is shown.
            void fetchApiStatus()
              .then((next) => {
                if (seq === loadSeq.current) setApiStatus(next);
              })
              .catch(() => {
                // Keep the previous status snapshot.
              });
            return demoOutcome('demo-auth-error', 'auth');
          }
          const reason =
            error instanceof ApiError && error.status === 409 ? 'demo-server-error' : 'demo-api-error';
          return demoOutcome(reason, 'sync');
        }
      }

      // 3. Demo fallbacks, each with a clear explanation.
      if (forceDemo) {
        return demoOutcome('demo-forced');
      }
      if (!reachable) {
        return demoOutcome('demo-server-offline');
      }
      if (status?.forcedDemo) {
        return demoOutcome('demo-forced');
      }
      if (status?.missing && status.missing.length > 0) {
        setApiStatus(status);
      }
      return demoOutcome('demo-no-keys');
    },
    [forceDemo],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Regenerate demo content in the new language without hitting the API.
  const firstLangRender = useRef(true);
  useEffect(() => {
    if (firstLangRender.current) {
      firstLangRender.current = false;
      return;
    }
    if (sourceRef.current !== 'demo') return;
    setActivities(buildDemoActivities(new Date()));
    setDemoPlan(buildDemoPlan(new Date()));
  }, [lang]);

  const modeMessage = useMemo(() => {
    switch (modeReason) {
      case 'loading':
        return t('Chargement des données…');
      case 'live':
        return apiStatus?.authMode === 'personal'
          ? t('Activités synchronisées depuis Garmin Connect.')
          : t('Activités synchronisées depuis Garmin Health API.');
      case 'demo-no-keys':
        return t('Aucune clé Garmin détectée : découverte avec des données de démo.');
      case 'demo-forced':
        return apiStatus?.forcedDemo && !forceDemo
          ? t('Mode démo forcé côté serveur : données de test réalistes.')
          : t('Mode démo activé manuellement : données de test réalistes.');
      case 'demo-no-activities':
        return t('Aucune activité Garmin sur la période : les données de démonstration sont affichées.');
      case 'demo-auth-error':
        return t('Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.');
      case 'demo-api-error':
      case 'demo-server-error':
        return t('La synchronisation Garmin a échoué : les données de démonstration prennent le relais.');
      case 'demo-server-offline':
        return t('Serveur API injoignable : Stride utilise les données de démonstration.');
      default:
        return '';
    }
  }, [modeReason, apiStatus, forceDemo, t]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const outcome = await loadData(true);
      if (outcome?.source === 'garmin') {
        notify(t('Activités Garmin synchronisées'), 'success');
      } else if (outcome?.error === 'auth') {
        notify(
          t('Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé dans Garmin Connect.'),
          'warning',
        );
      } else if (outcome?.error === 'sync') {
        notify(
          t('La synchronisation Garmin a échoué : les données de démonstration sont affichées.'),
          'warning',
        );
      } else {
        notify(t('Données de démonstration actualisées'), 'success');
      }
    } finally {
      setRefreshing(false);
    }
  }, [loadData, notify, t]);

  const setGoalKm = useCallback((value: number) => {
    if (!Number.isFinite(value)) return;
    const next = Math.round(clamp(value, MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL));
    setGoalKmState(next);
    writeStorage(STORAGE_KEYS.goal, String(next));
  }, []);

  const setRunnerName = useCallback(
    (value: string) => {
      const next = value.trim().slice(0, 40) || t('Coureur');
      setRunnerNameState(next);
      writeStorage(STORAGE_KEYS.name, next);
    },
    [t],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((previous) => {
      const next = previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id];
      writeStorage(STORAGE_KEYS.favorites, JSON.stringify(next));
      return next;
    });
  }, []);

  const setForceDemo = useCallback((value: boolean) => {
    setForceDemoState(value);
    writeStorage(STORAGE_KEYS.forceDemo, value ? '1' : null);
  }, []);

  const dismissOnboarding = useCallback(() => {
    setOnboardingDismissed(true);
    writeStorage(STORAGE_KEYS.onboarding, '1');
  }, []);

  const restoreOnboarding = useCallback(() => {
    setOnboardingDismissed(false);
    writeStorage(STORAGE_KEYS.onboarding, null);
  }, []);

  const resetPreferences = useCallback(() => {
    writeStorage(STORAGE_KEYS.goal, null);
    writeStorage(STORAGE_KEYS.name, null);
    writeStorage(STORAGE_KEYS.favorites, null);
    writeStorage(STORAGE_KEYS.onboarding, null);
    writeStorage(STORAGE_KEYS.forceDemo, null);
    setGoalKmState(DEMO_PROFILE.weeklyGoalKm);
    setRunnerNameState(DEMO_PROFILE.name);
    setFavorites([]);
    setOnboardingDismissed(false);
    setForceDemoState(false);
  }, []);

  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  const value = useMemo<AppContextValue>(
    () => ({
      activities,
      source,
      loading,
      refreshing,
      lastSync,
      apiReachable,
      apiStatus,
      modeReason,
      modeMessage,
      goalKm,
      setGoalKm,
      runnerName,
      setRunnerName,
      favorites,
      toggleFavorite,
      forceDemo,
      setForceDemo,
      onboardingDismissed,
      dismissOnboarding,
      restoreOnboarding,
      resetPreferences,
      demoPlan,
      helpOpen,
      openHelp,
      closeHelp,
      toast,
      notify,
      dismissToast,
      refresh,
    }),
    [
      activities,
      source,
      loading,
      refreshing,
      lastSync,
      apiReachable,
      apiStatus,
      modeReason,
      modeMessage,
      goalKm,
      setGoalKm,
      runnerName,
      setRunnerName,
      favorites,
      toggleFavorite,
      forceDemo,
      setForceDemo,
      onboardingDismissed,
      dismissOnboarding,
      restoreOnboarding,
      resetPreferences,
      demoPlan,
      helpOpen,
      openHelp,
      closeHelp,
      toast,
      notify,
      dismissToast,
      refresh,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp doit être utilisé à l’intérieur de <AppProvider>.');
  }
  return context;
}
