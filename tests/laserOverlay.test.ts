import { describe, expect, it, vi } from "vitest";
import { LaserState, TRAIL_LIFETIME_MS, segmentsOf } from "../src/features/presentation/laserModel";
import { renderLaser } from "../src/features/presentation/laserRenderer";

describe("segmentsOf", () => {
  const stroke = [
    { x: 0, y: 0, t: 0 },
    { x: 1, y: 1, t: 1 },
    { x: 2, y: 2, t: 2 },
  ];

  it("pairs each point with the one before it", () => {
    expect(segmentsOf(stroke).map(([from, to]) => [from.x, to.x])).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it("has no segments for a stroke of one point or none", () => {
    expect(segmentsOf(stroke.slice(0, 1))).toEqual([]);
    expect(segmentsOf([])).toEqual([]);
  });
});

describe("LaserState", () => {
  it("starts a stroke on press and extends it while dragging", () => {
    const state = new LaserState();
    state.begin(10, 10, 0);
    state.move(20, 20, 5);
    expect(state.drawing).toBe(true);
    expect(state.strokes).toHaveLength(1);
    expect(state.strokes[0]).toHaveLength(2);
    expect(state.pointer).toEqual({ x: 20, y: 20 });
  });

  it("moves the dot without drawing when no drag is in progress", () => {
    const state = new LaserState();
    state.move(5, 5, 0);
    expect(state.pointer).toEqual({ x: 5, y: 5 });
    expect(state.strokes).toEqual([]);
  });

  it("keeps each drag as its own stroke so they are not joined by a line", () => {
    const state = new LaserState();
    state.begin(0, 0, 0);
    state.end();
    state.begin(50, 50, 10);
    expect(state.strokes).toHaveLength(2);
  });

  it("hides the dot when the cursor leaves, but not in the middle of a drag", () => {
    const state = new LaserState();
    state.move(1, 1, 0);
    state.leave();
    expect(state.pointer).toBeNull();
    state.begin(2, 2, 0);
    state.leave();
    expect(state.pointer).toEqual({ x: 2, y: 2 });
  });

  it("forgets faded points when pruned", () => {
    const state = new LaserState();
    state.begin(0, 0, 0);
    state.end();
    state.prune(TRAIL_LIFETIME_MS + 1);
    expect(state.strokes).toEqual([]);
  });
});

const recordingSurface = () => {
  const strokeStyles: string[] = [];
  const widths: number[] = [];
  const context = {
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(() => {
      strokeStyles.push(context.strokeStyle);
      widths.push(context.lineWidth);
    }),
    arc: vi.fn(),
    fill: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  };
  return {
    context,
    strokeStyles,
    widths,
    surface: {
      context: context as unknown as CanvasRenderingContext2D,
      width: 800,
      height: 600,
      ratio: 2,
    },
  };
};

describe("renderLaser", () => {
  it("clears the surface and scales for the pixel ratio before drawing", () => {
    const { surface, context } = recordingSurface();
    renderLaser(surface, new LaserState(), 0);
    expect(context.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
  });

  it("draws one segment per pair of points and nothing for an idle laser", () => {
    const { surface, context } = recordingSurface();
    const state = new LaserState();
    renderLaser(surface, state, 0);
    expect(context.stroke).not.toHaveBeenCalled();

    state.begin(0, 0, 0);
    state.move(10, 10, 1);
    state.move(20, 20, 2);
    renderLaser(surface, state, 3);
    expect(context.stroke).toHaveBeenCalledTimes(2);
  });

  it("makes older parts of the trail dimmer and thinner than newer parts", () => {
    const { surface, strokeStyles, widths } = recordingSurface();
    const state = new LaserState();
    state.begin(0, 0, 0);
    state.move(10, 10, 100);
    state.move(20, 20, 800);
    renderLaser(surface, state, 850);
    const alpha = (style: string) => Number(style.replace(/.*,\s*([\d.]+)\)$/, "$1"));
    expect(alpha(strokeStyles[0] ?? "")).toBeLessThan(alpha(strokeStyles[1] ?? ""));
    expect(widths[0] ?? 0).toBeLessThan(widths[1] ?? 0);
  });

  it("draws the glowing dot only while there is a pointer", () => {
    const { surface, context } = recordingSurface();
    const state = new LaserState();
    renderLaser(surface, state, 0);
    expect(context.arc).not.toHaveBeenCalled();
    state.move(30, 30, 0);
    renderLaser(surface, state, 0);
    expect(context.arc).toHaveBeenCalledTimes(2);
  });

  it("removes faded points as part of each frame", () => {
    const { surface } = recordingSurface();
    const state = new LaserState();
    state.begin(0, 0, 0);
    state.end();
    renderLaser(surface, state, TRAIL_LIFETIME_MS * 2);
    expect(state.strokes).toEqual([]);
  });
});
