import { describe, expect, it } from "vitest";
import { clampToViewport } from "../src/shared/menu/menuPosition";

const viewport = { width: 1000, height: 800 };
const menu = { width: 200, height: 300 };

describe("clampToViewport", () => {
  it("leaves a menu that already fits where it is", () => {
    expect(clampToViewport({ x: 100, y: 100 }, menu, viewport)).toEqual({ x: 100, y: 100 });
  });

  it("pulls a menu back from the right and bottom edges, keeping the margin", () => {
    expect(clampToViewport({ x: 950, y: 790 }, menu, viewport)).toEqual({ x: 792, y: 492 });
  });

  it("pushes a menu that starts off the left or top back to the margin", () => {
    expect(clampToViewport({ x: -50, y: -10 }, menu, viewport)).toEqual({ x: 8, y: 8 });
  });

  it("keeps a menu bigger than the window at the top left instead of off screen", () => {
    expect(clampToViewport({ x: 300, y: 300 }, { width: 2000, height: 2000 }, viewport)).toEqual({
      x: 8,
      y: 8,
    });
  });

  it("uses a custom margin", () => {
    expect(clampToViewport({ x: 990, y: 0 }, menu, viewport, 20)).toEqual({ x: 780, y: 20 });
  });
});
