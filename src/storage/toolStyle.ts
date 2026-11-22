import type { AppState } from "@excalidraw/excalidraw/types";

/**
 * The per-drawing 'current item' settings a user configures in the properties panel: colours,
 * stroke, font, text alignment, arrow type and arrowheads, plus object snapping.
 *
 * Excalidraw treats these as browser-only, so its file serializer drops them. We persist them
 * per drawing. Viewport, selection and the active tool are left out on purpose: they are state,
 * not style.
 */
export const TOOL_STYLE_KEYS = [
  "currentItemStrokeColor",
  "currentItemBackgroundColor",
  "currentItemFillStyle",
  "currentItemStrokeWidth",
  "currentItemStrokeStyle",
  "currentItemRoughness",
  "currentItemOpacity",
  "currentItemRoundness",
  "currentItemFontFamily",
  "currentItemFontSize",
  "currentItemTextAlign",
  "currentItemArrowType",
  "currentItemStartArrowhead",
  "currentItemEndArrowhead",
  "currentChartType",
  "objectsSnapModeEnabled",
] as const satisfies readonly (keyof AppState)[];

/** One of the persisted tool style setting names. */
export type ToolStyleKey = (typeof TOOL_STYLE_KEYS)[number];

/**
 * Extracts the tool style settings that are set, in a fixed key order. The stable order keeps the
 * serialized scene identical between saves, so comparisons do not report false changes.
 */
export const pickToolStyle = (
  appState: Partial<AppState>,
): Partial<Pick<AppState, ToolStyleKey>> => {
  const picked: Record<string, unknown> = {};
  for (const key of TOOL_STYLE_KEYS) {
    const value = appState[key];
    if (value !== undefined) picked[key] = value;
  }
  return picked as Partial<Pick<AppState, ToolStyleKey>>;
};
