import { describe, expect, it } from "vitest";
import type { CheckpointMeta } from "../src/domain/checkpoint";
import {
  checkpointTitle,
  elementCountText,
  formatAbsolute,
} from "../src/features/history/checkpointText";
import { previewNav } from "../src/features/history/previewNavigation";
import { backdropOf } from "../src/features/history/previewSvg";
import { describePreview } from "../src/features/history/previewView";

const checkpoint = (overrides: Partial<CheckpointMeta>): CheckpointMeta =>
  ({
    id: "c",
    kind: "auto",
    label: null,
    elementCount: 1,
    ...overrides,
  }) as unknown as CheckpointMeta;

describe("checkpointTitle", () => {
  it("prefers the label the user gave", () => {
    expect(checkpointTitle(checkpoint({ label: "Before refactor", kind: "manual" }))).toBe(
      "Before refactor",
    );
  });

  it("names unlabelled versions by their kind", () => {
    expect(checkpointTitle(checkpoint({ kind: "manual" }))).toBe("Checkpoint");
    expect(checkpointTitle(checkpoint({ kind: "auto" }))).toBe("Autosave");
  });
});

describe("elementCountText", () => {
  it("uses the singular only for exactly one", () => {
    expect(elementCountText(0)).toBe("0 elements");
    expect(elementCountText(1)).toBe("1 element");
    expect(elementCountText(2)).toBe("2 elements");
  });
});

describe("formatAbsolute", () => {
  it("includes the year, and spells the month out in the long style", () => {
    const at = Date.UTC(2026, 10, 22, 9, 14);
    expect(formatAbsolute(at, "long")).toMatch(/2026/);
    expect(formatAbsolute(at, "long").length).toBeGreaterThan(
      formatAbsolute(at, "medium").length - 1,
    );
  });
});

describe("previewNav", () => {
  it("treats a higher index as older, since the list is newest first", () => {
    expect(previewNav(1, 3)).toEqual({
      hasOlder: true,
      hasNewer: true,
      older: 2,
      newer: 0,
      position: 2,
    });
  });

  it("cannot go newer from the newest version", () => {
    expect(previewNav(0, 3)).toMatchObject({ hasNewer: false, hasOlder: true, position: 3 });
  });

  it("cannot go older from the oldest version", () => {
    expect(previewNav(2, 3)).toMatchObject({ hasOlder: false, hasNewer: true, position: 1 });
  });

  it("allows no movement when there is only one version", () => {
    expect(previewNav(0, 1)).toMatchObject({ hasOlder: false, hasNewer: false, position: 1 });
  });
});

describe("backdropOf", () => {
  const svgWith = (markup: string, attrs = ""): SVGSVGElement => {
    const holder = document.createElement("div");
    holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${markup}</svg>`;
    return holder.firstElementChild as unknown as SVGSVGElement;
  };

  it("reads the background fill of the exported SVG", () => {
    expect(backdropOf(svgWith('<rect fill="#ffffff"/>'))).toEqual({
      color: "#ffffff",
      filter: null,
    });
  });

  it("also carries the dark mode filter, so the margin is inverted like the drawing", () => {
    const svg = svgWith('<rect fill="#ffffff"/>', 'filter="invert(93%) hue-rotate(180deg)"');
    expect(backdropOf(svg)).toEqual({ color: "#ffffff", filter: "invert(93%) hue-rotate(180deg)" });
  });

  it("has no backdrop when there is no background rectangle or it is transparent", () => {
    expect(backdropOf(svgWith("<g/>"))).toBeNull();
    expect(backdropOf(svgWith('<rect fill="none"/>'))).toBeNull();
  });
});

describe("describePreview", () => {
  it("shows a loading note until a result arrives", () => {
    expect(describePreview(null)).toMatchObject({
      state: "loading",
      svg: null,
      note: "Loading preview...",
    });
  });

  it("explains an empty or failed version instead of showing nothing", () => {
    expect(describePreview({ status: "empty" }).note).toMatch(/empty drawing/);
    expect(describePreview({ status: "error" }).note).toMatch(/could not be displayed/);
    expect(describePreview({ status: "error" }).state).toBe("error");
  });

  it("shows the drawing and no note when it is ready", () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const view = describePreview({
      status: "ready",
      svg,
      backdrop: { color: "#fff", filter: null },
    });
    expect(view).toEqual({
      state: "ready",
      svg,
      backdrop: { color: "#fff", filter: null },
      note: null,
    });
  });
});
