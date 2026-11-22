import { describe, expect, it } from "vitest";
import { TOOL_STYLE_KEYS, pickToolStyle } from "../src/storage/toolStyle";

describe("pickToolStyle", () => {
  it("keeps only the per-drawing tool style settings", () => {
    const picked = pickToolStyle({
      currentItemFontFamily: 5,
      currentItemArrowType: "elbow",
      scrollX: 120,
      zoom: { value: 2 },
      selectedElementIds: { a: true },
      viewBackgroundColor: "#ffffff",
    } as never);
    expect(Object.keys(picked).sort()).toEqual(["currentItemArrowType", "currentItemFontFamily"]);
  });

  it("skips settings that are undefined", () => {
    expect(
      pickToolStyle({ currentItemFontSize: undefined, currentItemOpacity: 40 } as never),
    ).toEqual({
      currentItemOpacity: 40,
    });
  });

  it("covers the arrow, text and shape style settings a user configures", () => {
    for (const key of [
      "currentItemStrokeColor",
      "currentItemBackgroundColor",
      "currentItemFillStyle",
      "currentItemStrokeWidth",
      "currentItemStrokeStyle",
      "currentItemRoughness",
      "currentItemOpacity",
      "currentItemRoundness",
      "currentItemFontFamily",
      "currentItemFontSize",
      "currentItemTextAlign",
      "currentItemArrowType",
      "currentItemStartArrowhead",
      "currentItemEndArrowhead",
    ]) {
      expect(TOOL_STYLE_KEYS).toContain(key);
    }
  });

  it("never includes viewport, selection or transient state", () => {
    for (const key of [
      "scrollX",
      "scrollY",
      "zoom",
      "selectedElementIds",
      "activeTool",
      "newElement",
      "editingTextElement",
    ]) {
      expect(TOOL_STYLE_KEYS).not.toContain(key);
    }
  });

  it("returns the same key order every time so the saved scene is stable", () => {
    const style = {
      currentItemOpacity: 40,
      currentItemFontFamily: 5,
      currentItemArrowType: "round",
    } as never;
    const reversed = {
      currentItemArrowType: "round",
      currentItemFontFamily: 5,
      currentItemOpacity: 40,
    } as never;
    expect(JSON.stringify(pickToolStyle(style))).toBe(JSON.stringify(pickToolStyle(reversed)));
  });
});
