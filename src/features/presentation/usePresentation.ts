import type { ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { type RefObject, useCallback, useRef, useState } from "react";
import { slideFrames } from "../../domain/frames";
import {
  type FrameRendering,
  useExitFullscreenOnUnmount,
  useHiddenFrameDecorations,
  usePresentationKeys,
  useSlideFit,
} from "./presentationEffects";
import { useSlideIndex } from "./useSlideIndex";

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

const exitFullscreen = () => {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
};

/** What a presentation needs from the drawing: its slides and the user's frame setting. Null if it is empty. */
const prepare = (api: ExcalidrawImperativeAPI | null) => {
  const elements = api?.getSceneElements() ?? [];
  if (!api || elements.length === 0) return null;
  return { slides: slideFrames(elements), rendering: api.getAppState().frameRendering };
};

/**
 * Runs a slideshow over the drawing's frames: each frame is a slide, shown fullscreen with
 * Excalidraw's own UI hidden. A drawing with no frames is presented as one overview.
 */
export function usePresentation(
  api: ExcalidrawImperativeAPI | null,
  rootRef: RefObject<HTMLElement | null>,
): Presentation {
  const [presenting, setPresenting] = useState(false);
  const [slides, setSlides] = useState<readonly ExcalidrawFrameLikeElement[]>([]);
  const [laser, setLaser] = useState(false);
  const savedRendering = useRef<FrameRendering | null>(null);
  const count = Math.max(1, slides.length);
  const { index, next, prev, first, last } = useSlideIndex(count);

  const stop = useCallback(() => {
    setPresenting(false);
    exitFullscreen();
  }, []);

  const start = useCallback((): boolean => {
    const prepared = prepare(api);
    if (!prepared) return false;
    savedRendering.current = prepared.rendering;
    setSlides(prepared.slides);
    first();
    setLaser(false);
    setPresenting(true);
    void rootRef.current?.requestFullscreen?.().catch(() => undefined);
    return true;
  }, [api, rootRef, first]);

  const toggleLaser = useCallback(() => setLaser((on) => !on), []);

  useHiddenFrameDecorations(api, presenting, savedRendering);
  useSlideFit(api, presenting, slides, index);
  usePresentationKeys(presenting, { next, prev, first, last, laser: toggleLaser, exit: stop });
  useExitFullscreenOnUnmount();

  const hasFrames = slides.length > 0;
  return { presenting, index, count, hasFrames, laser, start, stop, next, prev, toggleLaser };
}
