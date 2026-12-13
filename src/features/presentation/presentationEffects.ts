import type { ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { type RefObject, useEffect, useRef } from "react";
import { type PresentationAction, keyToAction } from "./presentationModel";

/** How much of the screen a frame fills when presented. Below 1 leaves a margin. */
const FIT_FACTOR = 0.92;
/** Duration of the animated move between slides. */
const SCROLL_MS = 420;
/** Wait for fullscreen to settle before fitting the first slide, otherwise it fits the old size. */
const FIRST_SLIDE_DELAY_MS = 260;

/** Excalidraw's setting for how frame outlines and names are drawn. */
export type FrameRendering = AppState["frameRendering"];

/** What each presentation key does. The keys are the action names `keyToAction` returns. */
export type PresentationActions = Record<PresentationAction, () => void>;

/** Scrolls and zooms to a slide's frame, or to the whole drawing when there are no frames. */
const showSlide = (api: ExcalidrawImperativeAPI, slide: ExcalidrawFrameLikeElement | undefined) => {
  const animation = { animate: true, duration: SCROLL_MS };
  if (slide)
    api.scrollToContent(slide, {
      fitToViewport: true,
      viewportZoomFactor: FIT_FACTOR,
      ...animation,
    });
  else api.scrollToContent(undefined, { fitToContent: true, ...animation });
};

/**
 * Frame outlines and names are editing aids, not part of a slide. Hides them while presenting and
 * puts the user's own setting back afterwards.
 */
export function useHiddenFrameDecorations(
  api: ExcalidrawImperativeAPI | null,
  presenting: boolean,
  saved: RefObject<FrameRendering | null>,
): void {
  useEffect(() => {
    const base = saved.current;
    if (!api || !presenting || !base) return;
    api.updateScene({ appState: { frameRendering: { ...base, name: false, outline: false } } });
    return () => api.updateScene({ appState: { frameRendering: base } });
  }, [api, presenting, saved]);
}

/**
 * Moves to the current slide whenever it changes, and fits it again if the window is resized,
 * which includes entering or leaving fullscreen.
 */
export function useSlideFit(
  api: ExcalidrawImperativeAPI | null,
  presenting: boolean,
  slides: readonly ExcalidrawFrameLikeElement[],
  index: number,
): void {
  useEffect(() => {
    if (!api || !presenting) return;
    const fit = () => showSlide(api, slides[index]);
    const timer = setTimeout(fit, index === 0 ? FIRST_SLIDE_DELAY_MS : 0);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", fit);
    };
  }, [api, presenting, slides, index]);
}

/**
 * Listens for the presentation keys on the window, before Excalidraw sees them, so arrows and space
 * change slides instead of panning the canvas. Leaving fullscreen with the browser's own Esc, which
 * sends no key event, ends the show too. The latest `actions` are always used, so callers can pass
 * fresh functions on every render.
 */
export function usePresentationKeys(presenting: boolean, actions: PresentationActions): void {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    if (!presenting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const action = keyToAction(event);
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      latest.current[action]();
    };
    const onFullscreenChange = () => !document.fullscreenElement && latest.current.exit();
    window.addEventListener("keydown", onKeyDown, { capture: true });
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [presenting]);
}

/** Leaves fullscreen if the editor is closed in the middle of a presentation. */
export function useExitFullscreenOnUnmount(): void {
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );
}
