import { FONT_FAMILY, setCustomTextMetricsProvider } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fitTextToFonts } from "../src/features/editor/textFit";
import { fitPastedText, fitSceneText, fitTextOnceOpened } from "../src/features/editor/textFitting";
import sample from "./fixtures/clippedText.json";

// A trimmed excalidraw.com clipboard whose Comic Shanns labels were measured with another font:
// 'graphql query' is stored at 111.6 and 'stream' at 53.3, while 'graphql' (77) is right.
const sampleElements = (): ExcalidrawElement[] =>
  structuredClone(sample.elements) as unknown as ExcalidrawElement[];

const COMIC_SHANNS = FONT_FAMILY["Comic Shanns"];
const textNamed = (elements: readonly ExcalidrawElement[], text: string) =>
  elements.find((element) => element.type === "text" && element.text === text);

// Comic Shanns is monospaced at about 11px per character at size 20.
beforeAll(() => setCustomTextMetricsProvider({ getLineWidth: (text) => text.length * 11 }));

/** jsdom has no `document.fonts`. This one holds faces for the given families, all loaded. */
const stubFonts = (families: string[]) => {
  const faces = families.map((family) => ({ family: `"${family}"` }));
  const load = vi.fn(async () => faces);
  const fonts = { load, [Symbol.iterator]: () => faces[Symbol.iterator]() };
  Object.defineProperty(document, "fonts", { value: fonts, configurable: true });
  return load;
};

afterEach(() => {
  Reflect.deleteProperty(document, "fonts");
});

const fakeApi = (elements: ExcalidrawElement[]) => {
  const updateScene = vi.fn();
  const listeners = new Set<() => void>();
  const api = {
    getSceneElements: () => elements.filter((element) => !element.isDeleted),
    getSceneElementsIncludingDeleted: () => elements,
    updateScene,
    onChange: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  } as unknown as ExcalidrawImperativeAPI;
  const change = () => [...listeners].forEach((listener) => listener());
  return { api, updateScene, change };
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("fitting text to its font", () => {
  it("widens text that was measured with another font", () => {
    const fitted = fitTextToFonts(sampleElements(), new Set([COMIC_SHANNS]));
    expect(textNamed(fitted ?? [], "graphql query")?.width).toBe(143);
    expect(textNamed(fitted ?? [], "stream")?.width).toBe(66);
  });

  it("keeps the label centred where it was", () => {
    const stored = textNamed(sampleElements(), "stream");
    const fitted = textNamed(fitTextToFonts(sampleElements(), new Set([COMIC_SHANNS])) ?? [], "stream");
    expect(fitted && stored && fitted.x + fitted.width / 2).toBeCloseTo(
      stored ? stored.x + stored.width / 2 : 0,
    );
  });

  it("keeps correctly measured text where it is", () => {
    const elements = sampleElements();
    const fitted = fitTextToFonts(elements, new Set([COMIC_SHANNS]));
    expect(textNamed(fitted ?? [], "graphql")).toBe(textNamed(elements, "graphql"));
  });

  it("leaves text alone while its font has not loaded", () => {
    expect(fitTextToFonts(sampleElements(), new Set())).toBeNull();
  });

  it("bumps the version of fitted text so the change is saved and synced", () => {
    const stored = textNamed(sampleElements(), "stream");
    const fitted = textNamed(fitTextToFonts(sampleElements(), new Set([COMIC_SHANNS])) ?? [], "stream");
    expect(fitted?.version).toBeGreaterThan(stored?.version ?? Infinity);
  });

  it("reports nothing to do when every text already fits", () => {
    const once = fitTextToFonts(sampleElements(), new Set([COMIC_SHANNS])) ?? [];
    expect(fitTextToFonts(once, new Set([COMIC_SHANNS]))).toBeNull();
  });
});

describe("fitting text when a drawing is opened or pasted", () => {
  it("fits stored text to its font when a drawing is opened", async () => {
    stubFonts(["Comic Shanns"]);
    const { api, updateScene } = fakeApi(sampleElements());
    await fitSceneText(api);
    const elements = updateScene.mock.calls[0]?.[0]?.elements as ExcalidrawElement[];
    expect(textNamed(elements, "graphql query")?.width).toBe(143);
  });

  it("does not touch an opened drawing whose text already fits", async () => {
    stubFonts(["Comic Shanns"]);
    const { api, updateScene } = fakeApi(fitTextToFonts(sampleElements(), new Set([COMIC_SHANNS])) ?? []);
    await fitSceneText(api);
    expect(updateScene).not.toHaveBeenCalled();
  });

  it("does not measure an opened drawing before its fonts exist", async () => {
    stubFonts([]);
    const { api, updateScene } = fakeApi(sampleElements());
    await fitSceneText(api);
    expect(updateScene).not.toHaveBeenCalled();
  });

  it("waits for Excalidraw to set up its fonts before fitting an opened drawing", async () => {
    stubFonts([]);
    const { api, updateScene, change } = fakeApi(sampleElements());
    fitTextOnceOpened(api);
    change();
    await settle();
    expect(updateScene).not.toHaveBeenCalled();

    stubFonts(["Excalifont", "Comic Shanns"]);
    change();
    change();
    await settle();
    expect(updateScene).toHaveBeenCalledTimes(1);
  });

  it("fits pasted text to its font before it is placed", async () => {
    stubFonts(["Comic Shanns"]);
    const data = { elements: sampleElements() };
    expect(await fitPastedText(data)).toBe(true);
    expect(textNamed(data.elements, "stream")?.width).toBe(66);
  });

  it("leaves a paste without elements to Excalidraw", async () => {
    const load = stubFonts(["Comic Shanns"]);
    expect(await fitPastedText({ text: "hello" })).toBe(true);
    expect(load).not.toHaveBeenCalled();
  });
});
