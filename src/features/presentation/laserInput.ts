import type { LaserState } from "./laserModel";

/**
 * Feeds the pointer events of a canvas into the laser state: pressing starts a stroke, moving
 * extends it, and releasing or leaving ends it. Returns a function that removes the listeners.
 */
export function attachLaserInput(canvas: HTMLCanvasElement, state: LaserState): () => void {
  const local = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const onDown = (event: PointerEvent) => {
    canvas.setPointerCapture(event.pointerId);
    state.begin(local(event).x, local(event).y, performance.now());
  };
  const onMove = (event: PointerEvent) =>
    state.move(local(event).x, local(event).y, performance.now());
  const onUp = (event: PointerEvent) => {
    state.end();
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };
  const handlers: [string, (event: PointerEvent) => void][] = [
    ["pointerdown", onDown],
    ["pointermove", onMove],
    ["pointerup", onUp],
    ["pointercancel", onUp],
    ["pointerleave", () => state.leave()],
  ];

  for (const [type, handler] of handlers) canvas.addEventListener(type, handler as EventListener);
  return () => {
    for (const [type, handler] of handlers)
      canvas.removeEventListener(type, handler as EventListener);
  };
}
