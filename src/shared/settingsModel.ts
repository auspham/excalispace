import type { DrawingSort } from "../domain/drawing";
/** A resolved theme. Settings such as `system` and `match` are turned into one of these. */
export type Theme = "light" | "dark";
/** App theme choice. `system` follows the operating system. */
export type AppPreference = "system" | "light" | "dark";
/** Canvas theme choice. `match` follows the app theme. */
export type CanvasPreference = "match" | "light" | "dark";
/** How large the interface text is. `default` is the original size. */
export type UiSize = "small" | "default" | "large" | "larger";
/** How drawings are sorted. The same set of options as the domain's sort. */
export type SortKey = DrawingSort;

/** The user's settings: app theme, canvas theme, interface size and how drawings are sorted. */
export interface AppSettings {
  app: AppPreference;
  canvas: CanvasPreference;
  uiSize: UiSize;
  sort: SortKey;
}

/** Settings for a first visit: follow the system, canvas matches the app, normal size, newest first. */
export const DEFAULT_SETTINGS: AppSettings = {
  app: "system",
  canvas: "match",
  uiSize: "default",
  sort: "created",
};

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

const isAppPreference = (value: unknown): value is AppPreference =>
  value === "system" || isTheme(value);

const isSortKey = (value: unknown): value is SortKey =>
  value === "created" || value === "modified" || value === "name";

const isUiSize = (value: unknown): value is UiSize =>
  value === "small" || value === "default" || value === "large" || value === "larger";

const isCanvasPreference = (value: unknown): value is CanvasPreference =>
  value === "match" || isTheme(value);

/** The stored text as an object, or null when it is not valid JSON or not an object. */
const parseStoredObject = (raw: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

/** `value` if it passes `isValid`, otherwise `fallback`. */
const valueOr = <T>(
  value: unknown,
  isValid: (candidate: unknown) => candidate is T,
  fallback: T,
): T => (isValid(value) ? value : fallback);

/**
 * Reads stored settings, falling back field by field when a value is missing or invalid, and
 * carrying the older single light or dark choice over into the app theme.
 */
export const parseSettings = (raw: string | null, legacyTheme: string | null): AppSettings => {
  if (raw === null) {
    return isTheme(legacyTheme) ? { ...DEFAULT_SETTINGS, app: legacyTheme } : DEFAULT_SETTINGS;
  }
  const stored = parseStoredObject(raw);
  if (!stored) return DEFAULT_SETTINGS;
  return {
    app: valueOr(stored.app, isAppPreference, DEFAULT_SETTINGS.app),
    canvas: valueOr(stored.canvas, isCanvasPreference, DEFAULT_SETTINGS.canvas),
    uiSize: valueOr(stored.uiSize, isUiSize, DEFAULT_SETTINGS.uiSize),
    sort: valueOr(stored.sort, isSortKey, DEFAULT_SETTINGS.sort),
  };
};

/** The theme actually in effect for the app, given the choice and the system setting. */
export const resolveAppTheme = (preference: AppPreference, systemIsDark: boolean): Theme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

/** The theme actually in effect for the canvas, given the choice and the app theme. */
export const resolveCanvasTheme = (preference: CanvasPreference, appTheme: Theme): Theme =>
  preference === "match" ? appTheme : preference;
