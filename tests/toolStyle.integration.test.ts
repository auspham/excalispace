import type { AppState } from "@excalidraw/excalidraw/types";
import { describe, expect, it } from "vitest";
import { fromPersistedScene, sceneFingerprint, toPersistedScene } from "../src/storage/scene";

const styled = {
  viewBackgroundColor: "#fafafa",
  currentItemFontFamily: 8,
  currentItemFontSize: 28,
  currentItemTextAlign: "center",
  currentItemArrowType: "elbow",
  currentItemStartArrowhead: "dot",
  currentItemEndArrowhead: "triangle",
  currentItemStrokeColor: "#e03131",
  currentItemOpacity: 60,
  scrollX: 500,
  scrollY: 250,
} as unknown as Partial<AppState>;

describe("tool style persistence with the real Excalidraw serializer", () => {
  it("brings the configured arrow and text style back after a save and reload", () => {
    const restored = fromPersistedScene(toPersistedScene([], styled), {});
    expect(restored.appState).toMatchObject({
      currentItemFontFamily: 8,
      currentItemFontSize: 28,
      currentItemTextAlign: "center",
      currentItemArrowType: "elbow",
      currentItemStartArrowhead: "dot",
      currentItemEndArrowhead: "triangle",
      currentItemStrokeColor: "#e03131",
      currentItemOpacity: 60,
      viewBackgroundColor: "#fafafa",
    });
  });

  it("does not persist the viewport", () => {
    const restored = fromPersistedScene(toPersistedScene([], styled), {});
    expect(restored.appState.scrollX).toBe(0);
    expect(restored.appState.scrollY).toBe(0);
  });

  it("falls back to Excalidraw's defaults for a drawing saved before styles were stored", () => {
    const legacy = JSON.stringify({
      type: "excalidraw",
      version: 2,
      elements: [],
      appState: { viewBackgroundColor: "#ffffff" },
    });
    const restored = fromPersistedScene(legacy, {});
    expect(restored.appState.currentItemFontFamily).toBeDefined();
    expect(restored.appState.currentItemArrowType).toBeDefined();
  });

  it("treats a style change on its own as a change worth saving", () => {
    const before = sceneFingerprint([], { ...styled, currentItemArrowType: "round" }, {});
    const after = sceneFingerprint([], { ...styled, currentItemArrowType: "elbow" }, {});
    expect(after).not.toBe(before);
  });

  it("ignores viewport movement when deciding whether anything changed", () => {
    const here = sceneFingerprint([], styled, {});
    const moved = sceneFingerprint([], { ...styled, scrollX: 999, scrollY: -40 }, {});
    expect(moved).toBe(here);
  });

  it("produces a stable scene when nothing changed", () => {
    expect(toPersistedScene([], styled)).toBe(toPersistedScene([], styled));
  });
});
