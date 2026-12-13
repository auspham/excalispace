import { describe, expect, it } from "vitest";
import { exportDrawing, exportFilename } from "../src/features/export/exporters";

describe("exportFilename", () => {
  it("adds the suffix for each format", () => {
    expect(exportFilename("png", "Plan")).toBe("Plan.excalidraw.png");
    expect(exportFilename("svg", "Plan")).toBe("Plan.excalidraw.svg");
    expect(exportFilename("pdf", "Plan")).toBe("Plan.pdf");
    expect(exportFilename("excalidraw", "Plan")).toBe("Plan.excalidraw");
  });

  it("makes the drawing's name safe for a filename", () => {
    expect(exportFilename("png", "Q1/Q2: plan?")).toBe("Q1-Q2- plan-.excalidraw.png");
  });

  it("falls back to a default name when nothing usable is left", () => {
    expect(exportFilename("pdf", "...")).toBe("drawing.pdf");
  });
});

describe("exportDrawing", () => {
  const empty = { name: "Empty", elements: [], appState: {}, files: {} };

  it("refuses to export a drawing with nothing in it, in every format", async () => {
    for (const format of ["png", "svg", "pdf", "excalidraw"] as const) {
      await expect(exportDrawing(format, empty)).rejects.toThrow(/nothing to export/);
    }
  });

  it("treats a drawing with only deleted elements as empty", async () => {
    const deleted = { ...empty, elements: [{ id: "a", isDeleted: true }] as never };
    await expect(exportDrawing("png", deleted)).rejects.toThrow(/nothing to export/);
  });
});
