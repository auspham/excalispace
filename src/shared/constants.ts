/** Quiet period after the last change before autosave writes. */
export const AUTOSAVE_DEBOUNCE_MS = 1000;
/** Minimum time between preview renders while autosaving. Rendering is costly. */
export const THUMBNAIL_INTERVAL_MS = 10_000;
/** Longest side of a preview image, in pixels. */
export const THUMBNAIL_PX = 320;
/** Name of the browser database holding the library. */
export const DB_NAME = "excalidraw-manager";
/**
 * Where the single light or dark choice was stored before app and canvas themes were separated.
 */
export const THEME_STORAGE_KEY = "excalidraw-manager:theme";
/** Read once to carry that older choice over into the new settings. */
export const LEGACY_THEME_STORAGE_KEY = THEME_STORAGE_KEY;
/** Where the user's settings are stored. */
export const SETTINGS_STORAGE_KEY = "excalidraw-manager:settings";
/**
 * Length of an automatic version's time window. Saves inside it update one version, then it freezes
 * and the next save starts a new one.
 */
export const AUTO_CHECKPOINT_INTERVAL_MS = 60 * 1000;
/** How many Before restore snapshots are kept per drawing. */
export const MAX_SAFETY_SNAPSHOTS = 10;
/** How long after a stroke is released the drawing is saved. */
export const STROKE_RELEASE_SAVE_MS = 200;
/** How long a drawing stays in Recently deleted before it is removed for good. */
export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
