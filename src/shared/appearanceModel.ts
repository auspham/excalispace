export type Theme = "light" | "dark";
export type AppPreference = "system" | "light" | "dark";
export type CanvasPreference = "match" | "light" | "dark";

export interface AppearanceSettings {
  app: AppPreference;
  canvas: CanvasPreference;
}

export const DEFAULT_SETTINGS: AppearanceSettings = { app: "system", canvas: "match" };

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

const isAppPreference = (value: unknown): value is AppPreference =>
  value === "system" || isTheme(value);

const isCanvasPreference = (value: unknown): value is CanvasPreference =>
  value === "match" || isTheme(value);

export const parseSettings = (
  raw: string | null,
  legacyTheme: string | null,
): AppearanceSettings => {
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        const { app, canvas } = parsed as Record<string, unknown>;
        return {
          app: isAppPreference(app) ? app : DEFAULT_SETTINGS.app,
          canvas: isCanvasPreference(canvas) ? canvas : DEFAULT_SETTINGS.canvas,
        };
      }
    } catch {
      return DEFAULT_SETTINGS;
    }
    return DEFAULT_SETTINGS;
  }
  return isTheme(legacyTheme) ? { ...DEFAULT_SETTINGS, app: legacyTheme } : DEFAULT_SETTINGS;
};

export const resolveAppTheme = (preference: AppPreference, systemIsDark: boolean): Theme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

export const resolveCanvasTheme = (preference: CanvasPreference, appTheme: Theme): Theme =>
  preference === "match" ? appTheme : preference;
