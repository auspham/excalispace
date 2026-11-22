import type { DrawingSort } from "../domain/drawing";
/** A resolved theme. Settings such as `system` and `match` are turned into one of these. */
export type Theme = "light" | "dark";
/** App theme choice. `system` follows the operating system. */
export type AppPreference = "system" | "light" | "dark";
/** Canvas theme choice. `match` follows the app theme. */
export type CanvasPreference = "match" | "light" | "dark";
/** How drawings are sorted. The same set of options as the domain's sort. */
export type SortKey = DrawingSort;

/** The user's settings: app theme, canvas theme and how drawings are sorted. */
export interface AppSettings {
  app: AppPreference;
  canvas: CanvasPreference;
  sort: SortKey;
}

/** Settings for a first visit: follow the system, canvas matches the app, newest first. */
export const DEFAULT_SETTINGS: AppSettings = { app: "system", canvas: "match", sort: "created" };

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

const isAppPreference = (value: unknown): value is AppPreference =>
  value === "system" || isTheme(value);

const isSortKey = (value: unknown): value is SortKey =>
  value === "created" || value === "modified" || value === "name";

const isCanvasPreference = (value: unknown): value is CanvasPreference =>
  value === "match" || isTheme(value);

/**
 * Reads stored settings, falling back field by field when a value is missing or invalid, and
 * carrying the older single light or dark choice over into the app theme.
 */
export const parseSettings = (raw: string | null, legacyTheme: string | null): AppSettings => {
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        const { app, canvas, sort } = parsed as Record<string, unknown>;
        return {
          app: isAppPreference(app) ? app : DEFAULT_SETTINGS.app,
          canvas: isCanvasPreference(canvas) ? canvas : DEFAULT_SETTINGS.canvas,
          sort: isSortKey(sort) ? sort : DEFAULT_SETTINGS.sort,
        };
      }
    } catch {
      return DEFAULT_SETTINGS;
    }
    return DEFAULT_SETTINGS;
  }
  return isTheme(legacyTheme) ? { ...DEFAULT_SETTINGS, app: legacyTheme } : DEFAULT_SETTINGS;
};

/** The theme actually in effect for the app, given the choice and the system setting. */
export const resolveAppTheme = (preference: AppPreference, systemIsDark: boolean): Theme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

/** The theme actually in effect for the canvas, given the choice and the app theme. */
export const resolveCanvasTheme = (preference: CanvasPreference, appTheme: Theme): Theme =>
  preference === "match" ? appTheme : preference;
