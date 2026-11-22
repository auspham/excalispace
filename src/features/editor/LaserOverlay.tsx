import { useEffect, useRef } from "react";
import { type Stroke, pruneStrokes, trailStrength } from "./laserModel";

const LASER_RGB = "255, 59, 48";
const MIN_WIDTH = 2;
const MAX_WIDTH = 8;
const DOT_RADIUS = 7;

/**
 * A laser pointer drawn on a canvas above the slide: a glowing dot that follows the cursor and a
 * fading trail while dragging.
 *
 * It is drawn here rather than by Excalidraw because Excalidraw's own laser cannot work in view
 * mode: its pan handler claims every drag first. View mode is what keeps a presentation read-only,
 * so it has to stay on.
 */
export function LaserOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let strokes: Stroke[] = [];
    let drawing = false;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let ratio = 1;

    const resize = () => {
      ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const render = () => {
      const now = performance.now();
      strokes = pruneStrokes(strokes, now);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      context.lineCap = "round";
      context.lineJoin = "round";

      for (const stroke of strokes) {
        for (let index = 1; index < stroke.length; index += 1) {
          const from = stroke[index - 1];
          const to = stroke[index];
          if (!from || !to) continue;
          const strength = trailStrength(now - to.t);
          context.strokeStyle = `rgba(${LASER_RGB}, ${strength})`;
          context.lineWidth = MIN_WIDTH + (MAX_WIDTH - MIN_WIDTH) * strength;
          context.beginPath();
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
          context.stroke();
        }
      }

      if (pointer) {
        const glow = context.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          DOT_RADIUS * 3,
        );
        glow.addColorStop(0, `rgba(${LASER_RGB}, 0.55)`);
        glow.addColorStop(1, `rgba(${LASER_RGB}, 0)`);
        context.fillStyle = glow;
        context.beginPath();
        context.arc(pointer.x, pointer.y, DOT_RADIUS * 3, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = `rgb(${LASER_RGB})`;
        context.beginPath();
        context.arc(
          pointer.x,
          pointer.y,
          drawing ? DOT_RADIUS * 0.8 : DOT_RADIUS * 0.6,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    const local = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      drawing = true;
      const { x, y } = local(event);
      pointer = { x, y };
      strokes.push([{ x, y, t: performance.now() }]);
    };
    const onMove = (event: PointerEvent) => {
      const { x, y } = local(event);
      pointer = { x, y };
      if (drawing) strokes[strokes.length - 1]?.push({ x, y, t: performance.now() });
    };
    const onUp = (event: PointerEvent) => {
      drawing = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const onLeave = () => {
      if (!drawing) pointer = null;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="laser-overlay" aria-hidden="true" />;
}
