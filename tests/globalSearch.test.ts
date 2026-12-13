import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { describe, expect, it } from "vitest";
import type { DrawingId } from "../src/domain/drawing";
import { sceneTexts } from "../src/features/search/sceneText";
import { type SearchEntry, searchLibrary, snippetOf } from "../src/features/search/searchLibrary";
import { isSearchShortcut } from "../src/features/search/searchShortcut";

const element = (fields: Record<string, unknown>): ExcalidrawElement =>
  ({ isDeleted: false, ...fields }) as unknown as ExcalidrawElement;

const textElement = (id: string, originalText: string, containerId: string | null = null) =>
  element({ id, type: "text", text: originalText, originalText, containerId });

const entry = (name: string, texts: string[] = [], path = ""): SearchEntry => ({
  id: name as DrawingId,
  name,
  path,
  texts: texts.map((text, index) => ({ elementId: `${name}-${index}`, text })),
});

describe("extracting searchable text from a scene", () => {
  it("collects text elements and frame titles", () => {
    const scene = [
      textElement("t1", "Hello"),
      element({ id: "f1", type: "frame", name: "Slide one" }),
      element({ id: "r1", type: "rectangle" }),
    ];
    expect(sceneTexts(scene)).toEqual([
      { elementId: "t1", text: "Hello" },
      { elementId: "f1", text: "Slide one" },
    ]);
  });

  it("uses the unwrapped text rather than the wrapped lines", () => {
    const wrapped = element({
      id: "t1",
      type: "text",
      text: "long\nline",
      originalText: "long line",
    });
    expect(sceneTexts([wrapped])[0]?.text).toBe("long line");
  });

  it("points text inside a shape at the shape", () => {
    expect(sceneTexts([textElement("t1", "Label", "box")])[0]?.elementId).toBe("box");
  });

  it("leaves out deleted elements and untitled frames", () => {
    const scene = [
      element({ id: "t1", type: "text", originalText: "gone", isDeleted: true }),
      element({ id: "f1", type: "frame", name: null }),
    ];
    expect(sceneTexts(scene)).toEqual([]);
  });
});

describe("searching the library", () => {
  it("finds canvas text ignoring case and points at the matching element", () => {
    const [result] = searchLibrary([entry("Notes", ["a Materialized view"])], "materialized");
    expect(result?.elementId).toBe("Notes-0");
    expect(result?.snippets).toEqual([{ before: "a ", match: "Materialized", after: " view" }]);
  });

  it("opens the drawing without an element for a name or folder match", () => {
    const results = searchLibrary([entry("Scaling", [], "System Designs / Patterns")], "pattern");
    expect(results.map((r) => [r.name, r.elementId, r.count])).toEqual([["Scaling", null, 1]]);
  });

  it("counts every occurrence and puts the drawing with most matches first", () => {
    const results = searchLibrary(
      [entry("one", ["view"]), entry("two", ["view view", "a view"])],
      "VIEW",
    );
    expect(results.map((r) => [r.name, r.count])).toEqual([
      ["two", 3],
      ["one", 1],
    ]);
  });

  it("shows at most three snippets", () => {
    const [result] = searchLibrary([entry("d", ["x", "x", "x", "x"])], "x");
    expect(result?.snippets).toHaveLength(3);
    expect(result?.count).toBe(4);
  });

  it("matches nothing for a blank query or missing text", () => {
    expect(searchLibrary([entry("d", ["text"])], "  ")).toEqual([]);
    expect(searchLibrary([entry("d", ["text"])], "absent")).toEqual([]);
  });

  it("trims long text around the match onto one line", () => {
    const text = `${"a".repeat(60)}\nneedle\n${"b".repeat(60)}`;
    const snippet = snippetOf(text, "needle");
    expect(snippet.match).toBe("needle");
    expect(snippet.before).toBe(`...${"a".repeat(39)} `);
    expect(snippet.after).toBe(` ${"b".repeat(39)}...`);
  });
});

describe("the search shortcut", () => {
  const press = (
    key: string,
    mods: Partial<Record<"ctrlKey" | "metaKey" | "shiftKey" | "altKey", boolean>>,
  ) => ({
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...mods,
  });

  it("opens with Ctrl+Shift+F or Cmd+Shift+F", () => {
    expect(isSearchShortcut(press("F", { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(isSearchShortcut(press("F", { metaKey: true, shiftKey: true }))).toBe(true);
  });

  it("leaves Ctrl+F to Excalidraw's own canvas search", () => {
    expect(isSearchShortcut(press("f", { ctrlKey: true }))).toBe(false);
    expect(isSearchShortcut(press("F", { ctrlKey: true, shiftKey: true, altKey: true }))).toBe(
      false,
    );
  });
});
