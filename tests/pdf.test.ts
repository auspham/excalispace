import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { pngsToPdf } from "../src/features/editor/pdf";

const ONE_BY_ONE_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (char) => char.charCodeAt(0),
);

describe("pngsToPdf", () => {
  it("produces a valid PDF with one page per image", async () => {
    const bytes = await pngsToPdf([
      { png: ONE_BY_ONE_PNG, pixelRatio: 1 },
      { png: ONE_BY_ONE_PNG, pixelRatio: 1 },
    ]);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const document = await PDFDocument.load(bytes);
    expect(document.getPageCount()).toBe(2);
  });

  it("sizes each page from the image pixels and pixel ratio", async () => {
    const bytes = await pngsToPdf([{ png: ONE_BY_ONE_PNG, pixelRatio: 0.5 }]);
    const [page] = (await PDFDocument.load(bytes)).getPages();
    expect(page?.getSize()).toEqual({ width: 2, height: 2 });
  });
});
