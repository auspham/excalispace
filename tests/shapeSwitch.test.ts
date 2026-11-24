import { describe, expect, it } from "vitest";
import { switchShapes } from "../src/features/editor/shapeSwitch";
import { arrow, rect, text } from "./helpers";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

const shape = (id: string, type: string): ExcalidrawElement =>
  ({ ...rect(id), type }) as unknown as ExcalidrawElement;

const typesOf = (elements: ExcalidrawElement[] | null) => elements?.map((e) => e.type);

describe("switching shape type", () => {
  it("turns a selected rectangle into a diamond", () => {
    expect(typesOf(switchShapes([shape("a", "rectangle")], false))).toEqual(["diamond"]);
  });

  it("wraps from ellipse back to rectangle", () => {
    expect(typesOf(switchShapes([shape("a", "ellipse")], false))).toEqual(["rectangle"]);
  });

  it("goes backwards with shift", () => {
    expect(typesOf(switchShapes([shape("a", "rectangle")], true))).toEqual(["ellipse"]);
  });

  it("switches every selected shape and keeps its id", () => {
    const result = switchShapes([shape("a", "rectangle"), shape("b", "diamond")], false);
    expect(result?.map((e) => [e.id, e.type])).toEqual([
      ["a", "diamond"],
      ["b", "ellipse"],
    ]);
  });

  it("bumps the version so the change is saved", () => {
    expect(switchShapes([rect("a", 3)], false)?.[0]?.version).toBeGreaterThan(3);
  });

  it("ignores a selection that contains an arrow", () => {
    expect(switchShapes([shape("a", "rectangle"), arrow("b")], false)).toBeNull();
  });

  it("ignores a selected text element", () => {
    expect(switchShapes([text("a")], false)).toBeNull();
  });

  it("ignores an empty selection", () => {
    expect(switchShapes([], false)).toBeNull();
  });
});
