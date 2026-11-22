import { type RefObject, useEffect, useRef } from "react";
import { trackCanvasSize } from "./canvasSize";
import { attachLaserInput } from "./laserInput";
import { LaserState } from "./laserModel";
import { renderLaser } from "./laserRenderer";

/** Runs the laser on a canvas: tracks its size, reads its pointer events, and repaints every frame. */
function useLaser(canvasRef: RefObject<HTMLCanvasElement | null>): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const state = new LaserState();
    const size = trackCanvasSize(canvas);
    const stopInput = attachLaserInput(canvas, state);
    let frame = requestAnimationFrame(function paint() {
      const surface = {
        context,
        width: canvas.clientWidth,
        height: canvas.clientHeight,
        ratio: size.ratio(),
      };
      renderLaser(surface, state, performance.now());
      frame = requestAnimationFrame(paint);
    });

    return () => {
      cancelAnimationFrame(frame);
      stopInput();
      size.stop();
    };
  }, [canvasRef]);
}

/**
 * A laser pointer on a canvas above the slide: a glowing dot and a fading trail while dragging.
 * Excalidraw's own laser cannot work in view mode (its pan handler claims every drag), and view
 * mode is what keeps a presentation read-only, hence this overlay.
 */
export function LaserOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLaser(canvasRef);
  return <canvas ref={canvasRef} className="laser-overlay" aria-hidden="true" />;
}
