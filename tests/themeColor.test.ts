/// <reference types="node" />
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { THEME_COLORS, applyThemeColor } from "../src/shared/themeColor";

const documentWithBar = (): Document => {
  const doc = document.implementation.createHTMLDocument("t");
  doc.head.innerHTML = '<meta name="theme-color" content="#000000" />';
  return doc;
};

describe("applyThemeColor", () => {
  it("colours the browser bar like the page background of each theme", () => {
    const doc = documentWithBar();
    applyThemeColor("dark", doc);
    expect(doc.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe("#0e0e11");
    applyThemeColor("light", doc);
    expect(doc.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe("#fbfaf8");
  });

  it("does nothing when the page has no theme-color tag", () => {
    const doc = document.implementation.createHTMLDocument("t");
    expect(() => applyThemeColor("dark", doc)).not.toThrow();
  });

  it("uses the colours the stylesheet gives the page background", () => {
    const tokens = readFileSync("src/styles/tokens.css", "utf8");
    expect(tokens).toContain(`--bg: ${THEME_COLORS.dark}`);
    expect(tokens).toContain(`--bg: ${THEME_COLORS.light}`);
  });
});
