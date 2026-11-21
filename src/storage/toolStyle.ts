import type { AppState } from "@excalidraw/excalidraw/types";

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

export type ToolStyleKey = (typeof TOOL_STYLE_KEYS)[number];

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
