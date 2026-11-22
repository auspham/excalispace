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
import { applyThemeColor } from "./themeColor";
import { LEGACY_THEME_STORAGE_KEY, SETTINGS_STORAGE_KEY } from "./constants";
import {
  type AppPreference,
  type AppSettings,
  type CanvasPreference,
  type SortKey,
  type Theme,
  type UiSize,
  parseSettings,
  resolveAppTheme,
  resolveCanvasTheme,
} from "./settingsModel";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Lets React follow changes to the operating system's dark mode setting. */
const subscribeToSystemTheme = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const systemIsDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

/**
 * Reads settings from storage. Storage can be unavailable, for example in private browsing, so it
 * falls back to defaults.
 */
const readSettings = (): AppSettings => {
  try {
    return parseSettings(
      localStorage.getItem(SETTINGS_STORAGE_KEY),
      localStorage.getItem(LEGACY_THEME_STORAGE_KEY),
    );
  } catch {
    return parseSettings(null, null);
  }
};

/** Saves settings. A failure is ignored: the choice still applies for this session. */
const writeSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
};

interface SettingsValue {
  settings: AppSettings;
  appTheme: Theme;
  canvasTheme: Theme;
  setAppPreference: (preference: AppPreference) => void;
  setCanvasPreference: (preference: CanvasPreference) => void;
  setUiSize: (uiSize: UiSize) => void;
  setSort: (sort: SortKey) => void;
  toggleAppTheme: () => void;
}

const SettingsContext = createContext<SettingsValue | null>(null);

/**
 * Holds the user's settings, works out the themes actually in effect, and sets `data-theme` on the
 * page. A small script in index.html applies the app theme before the first paint to avoid a flash
 * of the wrong theme, so keep the two in step.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(readSettings);
  const systemDark = useSyncExternalStore(subscribeToSystemTheme, systemIsDark);

  const appTheme = resolveAppTheme(settings.app, systemDark);
  const canvasTheme = resolveCanvasTheme(settings.canvas, appTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = appTheme;
    applyThemeColor(appTheme);
  }, [appTheme]);

  useEffect(() => {
    document.documentElement.dataset.uiSize = settings.uiSize;
  }, [settings.uiSize]);

  const update = useCallback((change: Partial<AppSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...change };
      writeSettings(next);
      return next;
    });
  }, []);

  const value = useMemo<SettingsValue>(
    () => ({
      settings,
      appTheme,
      canvasTheme,
      setAppPreference: (app) => update({ app }),
      setCanvasPreference: (canvas) => update({ canvas }),
      setUiSize: (uiSize) => update({ uiSize }),
      setSort: (sort) => update({ sort }),
      toggleAppTheme: () => update({ app: appTheme === "dark" ? "light" : "dark" }),
    }),
    [settings, appTheme, canvasTheme, update],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** The user's settings and the themes in effect. Throws outside a `SettingsProvider`. */
export function useSettings(): SettingsValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("useSettings must be used inside an SettingsProvider");
  return value;
}
