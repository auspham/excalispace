import {
  type LaserPoint,
  LaserState,
  type TrailPoint,
  segmentsOf,
  trailStrength,
} from "./laserModel";

const LASER_RGB = "255, 59, 48";
const MIN_WIDTH = 2;
const MAX_WIDTH = 8;
const DOT_RADIUS = 7;

/** A drawing surface the laser can be painted on, with the pixel ratio it is scaled by. */
export interface LaserSurface {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  ratio: number;
}

/** One piece of the trail. Newer pieces are brighter and thicker, so the trail tapers away. */
const drawSegment = (
  context: CanvasRenderingContext2D,
  from: TrailPoint,
  to: TrailPoint,
  now: number,
) => {
  const strength = trailStrength(now - to.t);
  context.strokeStyle = `rgba(${LASER_RGB}, ${strength})`;
  context.lineWidth = MIN_WIDTH + (MAX_WIDTH - MIN_WIDTH) * strength;
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
};

/** The glowing dot at the pointer, slightly bigger while a drag is in progress. */
const drawDot = (context: CanvasRenderingContext2D, pointer: LaserPoint, dragging: boolean) => {
  const { x, y } = pointer;
  const glow = context.createRadialGradient(x, y, 0, x, y, DOT_RADIUS * 3);
  glow.addColorStop(0, `rgba(${LASER_RGB}, 0.55)`);
  glow.addColorStop(1, `rgba(${LASER_RGB}, 0)`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, DOT_RADIUS * 3, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = `rgb(${LASER_RGB})`;
  context.beginPath();
  context.arc(x, y, dragging ? DOT_RADIUS * 0.8 : DOT_RADIUS * 0.6, 0, Math.PI * 2);
  context.fill();
};

/** Paints one frame of the laser: forgets faded points, clears the surface, then draws trail and dot. */
export function renderLaser(surface: LaserSurface, state: LaserState, now: number): void {
  const { context, width, height, ratio } = surface;
  state.prune(now);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const [from, to] of state.strokes.flatMap(segmentsOf)) drawSegment(context, from, to, now);
  if (state.pointer) drawDot(context, state.pointer, state.drawing);
}
