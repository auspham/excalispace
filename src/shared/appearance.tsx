import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { LEGACY_THEME_STORAGE_KEY, SETTINGS_STORAGE_KEY } from "./constants";
import {
  type AppPreference,
  type AppearanceSettings,
  type CanvasPreference,
  type Theme,
  parseSettings,
  resolveAppTheme,
  resolveCanvasTheme,
} from "./appearanceModel";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const subscribeToSystemTheme = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const systemIsDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

const readSettings = (): AppearanceSettings => {
  try {
    return parseSettings(
      localStorage.getItem(SETTINGS_STORAGE_KEY),
      localStorage.getItem(LEGACY_THEME_STORAGE_KEY),
    );
  } catch {
    return parseSettings(null, null);
  }
};

const writeSettings = (settings: AppearanceSettings): void => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
};

interface AppearanceValue {
  settings: AppearanceSettings;
  appTheme: Theme;
  canvasTheme: Theme;
  setAppPreference: (preference: AppPreference) => void;
  setCanvasPreference: (preference: CanvasPreference) => void;
  toggleAppTheme: () => void;
}

const AppearanceContext = createContext<AppearanceValue | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppearanceSettings>(readSettings);
  const systemDark = useSyncExternalStore(subscribeToSystemTheme, systemIsDark);

  const appTheme = resolveAppTheme(settings.app, systemDark);
  const canvasTheme = resolveCanvasTheme(settings.canvas, appTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = appTheme;
  }, [appTheme]);

  const update = useCallback((change: Partial<AppearanceSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...change };
      writeSettings(next);
      return next;
    });
  }, []);

  const value = useMemo<AppearanceValue>(
    () => ({
      settings,
      appTheme,
      canvasTheme,
      setAppPreference: (app) => update({ app }),
      setCanvasPreference: (canvas) => update({ canvas }),
      toggleAppTheme: () => update({ app: appTheme === "dark" ? "light" : "dark" }),
    }),
    [settings, appTheme, canvasTheme, update],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceValue {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("useAppearance must be used inside an AppearanceProvider");
  return value;
}
