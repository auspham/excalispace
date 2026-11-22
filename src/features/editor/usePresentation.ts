import type { ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { slideFrames } from "./frames";
import { keyToAction, stepIndex } from "./presentationModel";

/** How much of the screen a frame fills when presented. Below 1 leaves a margin. */
const FIT_FACTOR = 0.92;
/** Duration of the animated move between slides. */
const SCROLL_MS = 420;
/**
 * Wait for fullscreen to settle before fitting the first slide, otherwise it fits the old size.
 */
const FIRST_SLIDE_DELAY_MS = 260;

/** Excalidraw's setting for how frame outlines and names are drawn. */
type FrameRendering = AppState["frameRendering"];

/** Everything the editor needs to show and drive a presentation. */
export interface Presentation {
  presenting: boolean;
  index: number;
  count: number;
  hasFrames: boolean;
  laser: boolean;
  start: () => boolean;
  stop: () => void;
  next: () => void;
  prev: () => void;
  toggleLaser: () => void;
}

/**
 * Runs a slideshow over the drawing's frames: each frame is a slide, shown fullscreen with
 * Excalidraw's own UI hidden. A drawing with no frames is presented as one overview.
 */
export function usePresentation(
  api: ExcalidrawImperativeAPI | null,
  rootRef: RefObject<HTMLElement | null>,
): Presentation {
  const [presenting, setPresenting] = useState(false);
  const [index, setIndex] = useState(0);
  const [slides, setSlides] = useState<readonly ExcalidrawFrameLikeElement[]>([]);
  const [laser, setLaser] = useState(false);
  const savedRendering = useRef<FrameRendering | null>(null);

  const count = Math.max(1, slides.length);

  const stop = useCallback(() => {
    setPresenting(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);

  const start = useCallback((): boolean => {
    if (!api) return false;
    const elements = api.getSceneElements();
    if (elements.length === 0) return false;
    savedRendering.current = api.getAppState().frameRendering;
    setSlides(slideFrames(elements));
    setIndex(0);
    setLaser(false);
    setPresenting(true);
    void rootRef.current?.requestFullscreen?.().catch(() => undefined);
    return true;
  }, [api, rootRef]);

  const show = useCallback(
    (slideIndex: number) => {
      if (!api) return;
      const target = slides[slideIndex];
      if (target) {
        api.scrollToContent(target, {
          fitToViewport: true,
          viewportZoomFactor: FIT_FACTOR,
          animate: true,
          duration: SCROLL_MS,
        });
      } else {
        api.scrollToContent(undefined, {
          fitToContent: true,
          animate: true,
          duration: SCROLL_MS,
        });
      }
    },
    [api, slides],
  );

  useEffect(() => {
    // Frame outlines and names are editing aids, not part of a slide. Hide them while presenting
    // and
    // put the user's setting back afterwards.
    if (!api || !presenting) return;
    const base = savedRendering.current;
    if (base) {
      api.updateScene({ appState: { frameRendering: { ...base, name: false, outline: false } } });
    }
    return () => {
      if (base) api.updateScene({ appState: { frameRendering: base } });
    };
  }, [api, presenting]);

  useEffect(() => {
    if (!presenting) return;
    // Move to the current slide whenever it changes, and fit it again if the window is resized,
    // which includes entering or leaving fullscreen.
    const timer = setTimeout(() => show(index), index === 0 ? FIRST_SLIDE_DELAY_MS : 0);
    const refit = () => show(index);
    window.addEventListener("resize", refit);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", refit);
    };
  }, [presenting, index, show]);

  const toggleLaser = useCallback(() => setLaser((on) => !on), []);

  const next = useCallback(() => setIndex((current) => stepIndex(current, 1, count)), [count]);
  const prev = useCallback(() => setIndex((current) => stepIndex(current, -1, count)), [count]);

  useEffect(() => {
    if (!presenting) return;
    // Handled on the window before Excalidraw sees the key, so arrows and space change slides
    // instead
    // of panning the canvas. Leaving fullscreen with the browser's own Esc also ends the show.
    const onKeyDown = (event: KeyboardEvent) => {
      const action = keyToAction(event);
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      if (action === "next") next();
      else if (action === "prev") prev();
      else if (action === "first") setIndex(0);
      else if (action === "last") setIndex(count - 1);
      else if (action === "laser") toggleLaser();
      else stop();
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) stop();
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [presenting, next, prev, count, toggleLaser, stop]);

  useEffect(
    // Leave fullscreen if the editor is closed in the middle of a presentation.
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );

  return {
    presenting,
    index,
    count,
    hasFrames: slides.length > 0,
    laser,
    start,
    stop,
    next,
    prev,
    toggleLaser,
  };
}
