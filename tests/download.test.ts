import { describe, expect, it } from "vitest";
import { safeFilename } from "../src/shared/download";

describe("safeFilename", () => {
  it("replaces characters that are unsafe in filenames", () => {
    expect(safeFilename('a/b\\c:d*e?f"g<h>i|j')).toBe("a-b-c-d-e-f-g-h-i-j");
  });

  it("trims whitespace and leading or trailing dots", () => {
    expect(safeFilename("  ..hidden.. ")).toBe("hidden");
    expect(safeFilename("My   plan")).toBe("My plan");
  });

  it("falls back when nothing usable remains", () => {
    expect(safeFilename("...")).toBe("drawing");
    expect(safeFilename("", "untitled")).toBe("untitled");
  });

  it("caps very long names", () => {
    expect(safeFilename("x".repeat(500)).length).toBe(120);
  });
});
