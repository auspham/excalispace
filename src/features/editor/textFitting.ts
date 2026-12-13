import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ClipboardData } from "@excalidraw/excalidraw/clipboard";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { fitTextToFonts } from "./textFit";
import { excalidrawFontsRegistered, loadTextFonts } from "./textFonts";

/**
 * Refits the open scene's text once its fonts have loaded. It updates the scene only when some
 * text changed, so a drawing that already fits is not saved again just because it was opened.
 */
export async function fitSceneText(api: ExcalidrawImperativeAPI): Promise<void> {
  const fonts = await loadTextFonts(api.getSceneElements());
  // Read the scene after the wait, so an edit made while fonts loaded is not overwritten.
  const fitted = fitTextToFonts(api.getSceneElementsIncludingDeleted(), fonts);
  if (fitted) api.updateScene({ elements: fitted, captureUpdate: CaptureUpdateAction.NEVER });
}

/**
 * Refits the opened drawing's text once, which repairs text that was stored clipped. Excalidraw
 * hands over its API before it registers its font faces, so the fit waits for the first change
 * event after they are registered. Returns a function that stops waiting.
 */
export function fitTextOnceOpened(api: ExcalidrawImperativeAPI): () => void {
  const stop = api.onChange(() => {
    if (!excalidrawFontsRegistered()) return;
    stop();
    void fitSceneText(api);
  });
  return stop;
}

/**
 * Excalidraw's `onPaste`. Excalidraw awaits it and then places `data.elements` with their stored
 * sizes, so the pasted text is refitted here first. Returning true lets the paste go ahead.
 */
export async function fitPastedText(data: ClipboardData): Promise<boolean> {
  if (!data.elements || data.programmaticAPI) return true;
  const fitted = fitTextToFonts(data.elements, await loadTextFonts(data.elements));
  if (fitted) data.elements = fitted;
  return true;
}
