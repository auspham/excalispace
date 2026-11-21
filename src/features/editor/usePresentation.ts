import type { ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { slideFrames } from "./frames";
import { keyToAction, stepIndex } from "./presentationModel";

const FIT_FACTOR = 0.92;
const SCROLL_MS = 420;
const FIRST_SLIDE_DELAY_MS = 260;

type FrameRendering = AppState["frameRendering"];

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
    if (!api || !presenting) return;
    const base = savedRendering.current;
    if (base) {
      api.updateScene({ appState: { frameRendering: { ...base, name: false, outline: false } } });
    }
    return () => {
      api.setActiveTool({ type: "selection" });
      if (base) api.updateScene({ appState: { frameRendering: base } });
    };
  }, [api, presenting]);

  useEffect(() => {
    if (!presenting) return;
    const timer = setTimeout(() => show(index), index === 0 ? FIRST_SLIDE_DELAY_MS : 0);
    const refit = () => show(index);
    window.addEventListener("resize", refit);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", refit);
    };
  }, [presenting, index, show]);

  const toggleLaser = useCallback(() => {
    if (!api) return;
    api.setActiveTool(laser ? { type: "hand" } : { type: "laser" });
    setLaser(!laser);
  }, [api, laser]);

  const next = useCallback(() => setIndex((current) => stepIndex(current, 1, count)), [count]);
  const prev = useCallback(() => setIndex((current) => stepIndex(current, -1, count)), [count]);

  useEffect(() => {
    if (!presenting) return;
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
