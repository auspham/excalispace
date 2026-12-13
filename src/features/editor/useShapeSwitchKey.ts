import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { switchShapes } from "./shapeSwitch";

// Controls that use Tab themselves, so focus on them must keep moving along.
const TAB_CONSUMERS = "input, textarea, select, button, a, [contenteditable]";

const consumesTab = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(TAB_CONSUMERS) !== null;

/** Applies the switch to the current selection. Returns whether it changed anything. */
function switchSelection(api: ExcalidrawImperativeAPI, backwards: boolean): boolean {
  const appState = api.getAppState();
  if (appState.viewModeEnabled || appState.editingTextElement) return false;
  const selected = api
    .getSceneElements()
    .filter((element) => appState.selectedElementIds[element.id]);
  const switched = switchShapes(selected, backwards);
  if (!switched) return false;
  const byId = new Map(switched.map((element) => [element.id, element]));
  api.updateScene({
    elements: api
      .getSceneElementsIncludingDeleted()
      .map((element) => byId.get(element.id) ?? element),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return true;
}

/**
 * Tab turns the selected rectangles, diamonds and ellipses into the next shape type, Shift+Tab
 * into the previous one. Anything else leaves Tab alone. It is one undo step.
 */
export function useShapeSwitchKey(api: ExcalidrawImperativeAPI | null): void {
  useEffect(() => {
    if (!api) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (consumesTab(event.target)) return;
      if (switchSelection(api, event.shiftKey)) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [api]);
}
