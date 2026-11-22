import { z } from "zod";
import { drawingSortSchema } from "../domain/drawing";
import { parseJson } from "./json";

const themeSchema = z.enum(["light", "dark"]);
const appPreferenceSchema = z.enum(["system", ...themeSchema.options]);
const canvasPreferenceSchema = z.enum(["match", ...themeSchema.options]);
const uiSizeSchema = z.enum(["small", "default", "large", "larger"]);

/**
 * The stored settings. Each field falls back to its default on its own when missing or invalid, so
 * one bad value never discards the others. The defaults are the first visit's settings: follow the
 * system, canvas matches the app, normal size, newest first.
 */
const settingsSchema = z.object({
  app: appPreferenceSchema.catch("system"),
  canvas: canvasPreferenceSchema.catch("match"),
  uiSize: uiSizeSchema.catch("default"),
  sort: drawingSortSchema.catch("created"),
});

/** A resolved theme. Settings such as `system` and `match` are turned into one of these. */
export type Theme = z.infer<typeof themeSchema>;
/** App theme choice. `system` follows the operating system. */
export type AppPreference = z.infer<typeof appPreferenceSchema>;
/** Canvas theme choice. `match` follows the app theme. */
export type CanvasPreference = z.infer<typeof canvasPreferenceSchema>;
/** How large the interface text is. `default` is the original size. */
export type UiSize = z.infer<typeof uiSizeSchema>;
/** How drawings are sorted. The same set of options as the domain's sort. */
export type SortKey = z.infer<typeof drawingSortSchema>;
/** The user's settings: app theme, canvas theme, interface size and how drawings are sorted. */
export type AppSettings = z.infer<typeof settingsSchema>;

/** Settings for a first visit. */
export const DEFAULT_SETTINGS: AppSettings = settingsSchema.parse({});

/**
 * Reads stored settings, falling back field by field, and carrying the older single light or dark
 * choice over into the app theme when there are no stored settings.
 */
export const parseSettings = (raw: string | null, legacyTheme: string | null): AppSettings => {
  const stored = raw === null ? { app: legacyTheme } : parseJson(raw);
  return settingsSchema.safeParse(stored).data ?? DEFAULT_SETTINGS;
};

/** The theme actually in effect for the app, given the choice and the system setting. */
export const resolveAppTheme = (preference: AppPreference, systemIsDark: boolean): Theme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

/** The theme actually in effect for the canvas, given the choice and the app theme. */
export const resolveCanvasTheme = (preference: CanvasPreference, appTheme: Theme): Theme =>
  preference === "match" ? appTheme : preference;
