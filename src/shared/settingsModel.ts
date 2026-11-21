import type { DrawingSort } from "../domain/drawing";
export type Theme = "light" | "dark";
export type AppPreference = "system" | "light" | "dark";
export type CanvasPreference = "match" | "light" | "dark";
export type SortKey = DrawingSort;

export interface AppSettings {
  app: AppPreference;
  canvas: CanvasPreference;
  sort: SortKey;
}

export const DEFAULT_SETTINGS: AppSettings = { app: "system", canvas: "match", sort: "created" };

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

const isAppPreference = (value: unknown): value is AppPreference =>
  value === "system" || isTheme(value);

const isSortKey = (value: unknown): value is SortKey =>
  value === "created" || value === "modified" || value === "name";

const isCanvasPreference = (value: unknown): value is CanvasPreference =>
  value === "match" || isTheme(value);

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

export const resolveAppTheme = (preference: AppPreference, systemIsDark: boolean): Theme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

export const resolveCanvasTheme = (preference: CanvasPreference, appTheme: Theme): Theme =>
  preference === "match" ? appTheme : preference;
