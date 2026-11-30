import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { focusStateSchema } from "./focusState";

/** Selects the element and scrolls it into view, unless the drawing no longer has it. */
function focusElement(api: ExcalidrawImperativeAPI, elementId: string): void {
  const element = api.getSceneElements().find((candidate) => candidate.id === elementId);
  if (!element) return;
  api.updateScene({ appState: { selectedElementIds: { [elementId]: true } } });
  api.scrollToContent(element, { fitToContent: true, maxZoom: 1, animate: true });
}

/**
 * Scrolls to and selects the element a search result points at, passed in the router state.
 * The state is cleared afterwards so a reload does not jump there again.
 */
export function useFocusMatch(api: ExcalidrawImperativeAPI | null): void {
  const { state } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const parsed = focusStateSchema.safeParse(state);
    if (!api || !parsed.success) return;
    const focus = () => {
      focusElement(api, parsed.data.focusElementId);
      void navigate(".", { replace: true, state: null });
    };
    if (api.getSceneElements().length > 0) return focus();
    // Excalidraw loads the scene after handing out its API, and scrolls to all content as it does.
    // Waiting for the first change with elements keeps that scroll from overriding this one.
    const unsubscribe = api.onChange((elements) => {
      if (elements.length === 0) return;
      unsubscribe();
      focus();
    });
    return unsubscribe;
  }, [api, state, navigate]);
}
