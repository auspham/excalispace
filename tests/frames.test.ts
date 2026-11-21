import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { describe, expect, it } from "vitest";
import { slideFrames } from "../src/features/editor/frames";

const el = (id: string, type: string, isDeleted = false): ExcalidrawElement =>
  ({ id, type, isDeleted }) as unknown as ExcalidrawElement;

describe("slideFrames", () => {
  it("returns live frames in scene order and ignores other elements", () => {
    const elements = [
      el("r1", "rectangle"),
      el("f2", "frame"),
      el("t1", "text"),
      el("f1", "magicframe"),
      el("f3", "frame", true),
    ];
    expect(slideFrames(elements).map((frame) => frame.id)).toEqual(["f2", "f1"]);
  });

  it("returns nothing when there are no frames", () => {
    expect(slideFrames([el("r", "rectangle")])).toEqual([]);
  });
});
