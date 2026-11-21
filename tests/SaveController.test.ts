import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type DrawingContent, type DrawingId, SaveStatus } from "../src/domain/drawing";
import { SaveController } from "../src/features/editor/SaveController";
import type { DrawingRepository } from "../src/storage/DrawingRepository";
import { appState, filesOf, image, rect } from "./helpers";

vi.mock("@excalidraw/excalidraw", async () => (await import("./excalidrawMock")).excalidrawMock);

const ID = "drawing-1" as DrawingId;

const emptyBaseline = (): DrawingContent => ({ elements: [], appState: appState(), files: {} });

const makeRepo = (saveContent = vi.fn().mockResolvedValue({})): DrawingRepository =>
  ({ saveContent }) as unknown as DrawingRepository;

const makeController = (repo: DrawingRepository, baseline: DrawingContent = emptyBaseline()) =>
  new SaveController({ repo, id: ID, baseline, debounceMs: 1000 });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SaveController", () => {
  it("does not write when the mount-time onChange carries no edits", async () => {
    const saveContent = vi.fn();
    const baseline: DrawingContent = {
      elements: [rect("a")],
      appState: appState(),
      files: {},
    };
    const controller = makeController(makeRepo(saveContent), baseline);
    controller.onChange(baseline.elements, appState(), {});
    await vi.advanceTimersByTimeAsync(5000);
    expect(saveContent).not.toHaveBeenCalled();
    expect(controller.getStatus()).toBe(SaveStatus.Saved);
  });

  it("saves an image file that arrives on a later tick than its element", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    const elements = [image("e1", "f1")];

    controller.onChange(elements, appState(), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(saveContent).toHaveBeenCalledTimes(1);

    controller.onChange(elements, appState(), filesOf("f1"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(saveContent).toHaveBeenCalledTimes(2);
    expect(saveContent.mock.calls[1]?.[1].files).toHaveProperty("f1");
  });

  it("coalesces rapid edits into one save", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([rect("a", 1)], appState(), {});
    await vi.advanceTimersByTimeAsync(400);
    controller.onChange([rect("a", 2)], appState(), {});
    await vi.advanceTimersByTimeAsync(400);
    controller.onChange([rect("a", 3)], appState(), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(saveContent).toHaveBeenCalledTimes(1);
    expect(saveContent.mock.calls[0]?.[1].elements[0]).toMatchObject({ version: 3 });
  });

  it("ignores appState changes that the serializer drops", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    const volatile = { viewBackgroundColor: "#ffffff", scrollX: 120, zoom: 2 };
    controller.onChange([], volatile as never, {});
    await vi.advanceTimersByTimeAsync(2000);
    expect(saveContent).not.toHaveBeenCalled();
  });

  it("saves persisted appState changes such as the background colour", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([], appState("#000000"), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("flush saves immediately without waiting for the debounce", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([rect("a")], appState(), {});
    await controller.flush();
    expect(saveContent).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("never runs two saves at once", async () => {
    let active = 0;
    let maxActive = 0;
    const saveContent = vi.fn().mockImplementation(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 500));
      active -= 1;
      return {};
    });
    const controller = makeController(makeRepo(saveContent));

    controller.onChange([rect("a", 1)], appState(), {});
    const first = controller.flush();
    await vi.advanceTimersByTimeAsync(100);
    expect(active).toBe(1);

    controller.onChange([rect("a", 2)], appState(), {});
    const second = controller.flush();
    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all([first, second]);

    expect(maxActive).toBe(1);
    expect(saveContent).toHaveBeenCalledTimes(2);
    expect(saveContent.mock.calls[1]?.[1].elements[0]).toMatchObject({ version: 2 });
  });

  it("collapses queued saves into one when nothing changed between them", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([rect("a", 1)], appState(), {});
    const first = controller.flush();
    controller.onChange([rect("a", 2)], appState(), {});
    const second = controller.flush();
    await Promise.all([first, second]);
    expect(saveContent).toHaveBeenCalledTimes(1);
    expect(saveContent.mock.calls[0]?.[1].elements[0]).toMatchObject({ version: 2 });
  });

  it("walks through Dirty, Saving and Saved", async () => {
    let release: () => void = () => undefined;
    const saveContent = vi
      .fn()
      .mockImplementation(() => new Promise((resolve) => (release = () => resolve({}))));
    const controller = makeController(makeRepo(saveContent));
    const seen: SaveStatus[] = [];
    controller.subscribe(() => seen.push(controller.getStatus()));

    controller.onChange([rect("a")], appState(), {});
    expect(controller.getStatus()).toBe(SaveStatus.Dirty);
    await vi.advanceTimersByTimeAsync(1000);
    expect(controller.getStatus()).toBe(SaveStatus.Saving);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(controller.getStatus()).toBe(SaveStatus.Saved);
    expect(seen).toEqual([SaveStatus.Dirty, SaveStatus.Saving, SaveStatus.Saved]);
  });

  it("returns to Saved when onChange fires again with identical content mid-save", async () => {
    let release: () => void = () => undefined;
    const saveContent = vi
      .fn()
      .mockImplementation(() => new Promise((resolve) => (release = () => resolve({}))));
    const controller = makeController(makeRepo(saveContent));

    controller.onChange([rect("a")], appState(), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(controller.getStatus()).toBe(SaveStatus.Saving);

    controller.onChange([rect("a")], appState(), {});
    release();
    await vi.advanceTimersByTimeAsync(0);

    expect(controller.getStatus()).toBe(SaveStatus.Saved);
    await vi.advanceTimersByTimeAsync(2000);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("reports Error when the repository rejects and recovers on the next flush", async () => {
    const saveContent = vi.fn().mockRejectedValueOnce(new Error("quota")).mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([rect("a")], appState(), {});
    await controller.flush();
    expect(controller.getStatus()).toBe(SaveStatus.Error);

    await controller.flush();
    expect(saveContent).toHaveBeenCalledTimes(2);
    expect(controller.getStatus()).toBe(SaveStatus.Saved);
  });

  it("generates a thumbnail on flush and throttles it during autosave", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const generateThumbnail = vi.fn().mockResolvedValue(new Uint8Array([1]));
    const controller = new SaveController({
      repo: makeRepo(saveContent),
      id: ID,
      baseline: emptyBaseline(),
      debounceMs: 1000,
      thumbnailIntervalMs: 10_000,
      generateThumbnail,
    });

    controller.onChange([rect("a", 1)], appState(), {});
    await controller.flush();
    expect(generateThumbnail).toHaveBeenCalledTimes(1);

    controller.onChange([rect("a", 2)], appState(), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(saveContent).toHaveBeenCalledTimes(2);
    expect(generateThumbnail).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(10_000);
    controller.onChange([rect("a", 3)], appState(), {});
    await vi.advanceTimersByTimeAsync(1000);
    expect(generateThumbnail).toHaveBeenCalledTimes(2);
  });
});

describe("SaveController.refreshThumbnail", () => {
  it("stores a thumbnail for the latest scene without saving content", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const setThumbnail = vi.fn().mockResolvedValue({});
    const generateThumbnail = vi.fn().mockResolvedValue(new Uint8Array([1]));
    const repo = { saveContent, setThumbnail } as unknown as DrawingRepository;
    const controller = new SaveController({
      repo,
      id: ID,
      baseline: emptyBaseline(),
      debounceMs: 1000,
      generateThumbnail,
    });
    controller.onChange([rect("a")], appState(), {});
    await controller.refreshThumbnail();
    expect(setThumbnail).toHaveBeenCalledTimes(1);
    expect(saveContent).not.toHaveBeenCalled();
  });

  it("does nothing before the first change and when no thumbnail is produced", async () => {
    const setThumbnail = vi.fn();
    const repo = { saveContent: vi.fn(), setThumbnail } as unknown as DrawingRepository;
    const controller = new SaveController({
      repo,
      id: ID,
      baseline: emptyBaseline(),
      generateThumbnail: vi.fn().mockResolvedValue(undefined),
    });
    await controller.refreshThumbnail();
    controller.onChange([rect("a")], appState(), {});
    await controller.refreshThumbnail();
    expect(setThumbnail).not.toHaveBeenCalled();
  });
});

describe("saving on stroke release", () => {
  const build = (saveContent = vi.fn().mockResolvedValue({})) => ({
    saveContent,
    controller: new SaveController({
      repo: makeRepo(saveContent),
      id: ID,
      baseline: emptyBaseline(),
      debounceMs: 1000,
      releaseDelayMs: 200,
    }),
  });

  it("saves shortly after the pointer is released instead of waiting for the debounce", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a")], appState(), {});
    controller.onPointerUp();
    await vi.advanceTimersByTimeAsync(199);
    expect(saveContent).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("still waits for the full debounce when there was no stroke", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a")], appState(), {});
    await vi.advanceTimersByTimeAsync(900);
    expect(saveContent).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(150);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("is not postponed by change events that keep arriving after the release", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a", 1)], appState(), {});
    controller.onPointerUp();
    for (let tick = 0; tick < 5; tick += 1) {
      await vi.advanceTimersByTimeAsync(40);
      controller.onChange([rect("a", 1)], appState(), {});
    }
    await vi.advanceTimersByTimeAsync(40);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });

  it("saves the latest scene when the final change lands just after the release", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a", 1)], appState(), {});
    controller.onPointerUp();
    controller.onChange([rect("a", 2)], appState(), {});
    await vi.advanceTimersByTimeAsync(250);
    expect(saveContent).toHaveBeenCalledTimes(1);
    expect(saveContent.mock.calls[0]?.[1].elements[0]).toMatchObject({ version: 2 });
  });

  it("saves once per stroke when strokes are drawn one after another", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a", 1)], appState(), {});
    controller.onPointerUp();
    await vi.advanceTimersByTimeAsync(300);
    controller.onChange([rect("a", 1), rect("b", 1)], appState(), {});
    controller.onPointerUp();
    await vi.advanceTimersByTimeAsync(300);
    expect(saveContent).toHaveBeenCalledTimes(2);
  });

  it("does nothing when released without any change, or before the first change", async () => {
    const { controller, saveContent } = build();
    controller.onPointerUp();
    await vi.advanceTimersByTimeAsync(500);
    controller.onChange([], appState(), {});
    controller.onPointerUp();
    await vi.advanceTimersByTimeAsync(500);
    expect(saveContent).not.toHaveBeenCalled();
  });

  it("cancels the pending release save when flushed", async () => {
    const { controller, saveContent } = build();
    controller.onChange([rect("a")], appState(), {});
    controller.onPointerUp();
    await controller.flush();
    await vi.advanceTimersByTimeAsync(500);
    expect(saveContent).toHaveBeenCalledTimes(1);
  });
});

describe("tool style changes", () => {
  const styled = (overrides: Record<string, unknown> = {}) =>
    ({
      viewBackgroundColor: "#ffffff",
      currentItemFontFamily: 5,
      currentItemArrowType: "round",
      ...overrides,
    }) as never;

  it("saves a change to the arrow or text style even though no element changed", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const controller = makeController(makeRepo(saveContent));
    controller.onChange([], styled(), {});
    await vi.advanceTimersByTimeAsync(1500);
    expect(saveContent).toHaveBeenCalledTimes(1);

    controller.onChange([], styled({ currentItemArrowType: "elbow" }), {});
    await vi.advanceTimersByTimeAsync(1500);
    expect(saveContent).toHaveBeenCalledTimes(2);
    expect(saveContent.mock.calls[1]?.[1].appState).toMatchObject({
      currentItemArrowType: "elbow",
    });
  });

  it("does not save when the style is unchanged since opening the drawing", async () => {
    const saveContent = vi.fn().mockResolvedValue({});
    const baseline = { elements: [], appState: styled(), files: {} };
    const controller = new SaveController({
      repo: makeRepo(saveContent),
      id: ID,
      baseline,
      debounceMs: 1000,
    });
    controller.onChange([], styled(), {});
    await vi.advanceTimersByTimeAsync(3000);
    expect(saveContent).not.toHaveBeenCalled();
  });

  it("marks the drawing as having unsaved changes as soon as the style changes", async () => {
    const baseline = { elements: [], appState: styled(), files: {} };
    const controller = new SaveController({ repo: makeRepo(), id: ID, baseline, debounceMs: 1000 });
    controller.onChange([], styled({ currentItemFontFamily: 8 }), {});
    expect(controller.getStatus()).toBe(SaveStatus.Dirty);
  });
});
