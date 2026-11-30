import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useState } from "react";
import { useFocusMatch } from "../search/useFocusMatch";
import { useShapeSwitchKey } from "./useShapeSwitchKey";

/**
 * The Excalidraw API once the canvas is ready, and the setter to hand to the canvas. It also runs
 * what acts on the canvas directly: the Tab shape switch and jumping to a search match.
 */
export function useCanvasApi() {
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  useShapeSwitchKey(api);
  useFocusMatch(api);
  return [api, setApi] as const;
}
