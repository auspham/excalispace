import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveStatus } from "../src/domain/drawing";
import { SaveStatusStore } from "../src/features/editor/SaveStatusStore";
import { ThumbnailMaker } from "../src/features/editor/ThumbnailMaker";
import { RestartableTimer } from "../src/shared/RestartableTimer";

const snapshot = { elements: [], appState: {}, files: {} } as never;

describe("SaveStatusStore", () => {
  it("starts as saved and tells subscribers about every real change", () => {
    const store = new SaveStatusStore();
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.get()).toBe(SaveStatus.Saved);
    store.set(SaveStatus.Dirty);
    store.set(SaveStatus.Dirty);
    store.set(SaveStatus.Saving);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.get()).toBe(SaveStatus.Saving);
  });

  it("stops telling a subscriber that has unsubscribed", () => {
    const store = new SaveStatusStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.set(SaveStatus.Dirty);
    expect(listener).not.toHaveBeenCalled();
  });

  it("is pending while there are unsaved edits or a write is running, but not when saved or failed", () => {
    const store = new SaveStatusStore();
    const pending = (status: SaveStatus) => {
      store.set(status);
      return store.isPending();
    };
    expect(pending(SaveStatus.Dirty)).toBe(true);
    expect(pending(SaveStatus.Saving)).toBe(true);
    expect(pending(SaveStatus.Saved)).toBe(false);
    expect(pending(SaveStatus.Error)).toBe(false);
  });
});

describe("RestartableTimer", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("runs the callback once after the delay", () => {
    const timer = new RestartableTimer();
    const callback = vi.fn();
    timer.start(100, callback);
    vi.advanceTimersByTime(99);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("cancels the pending run when started again", () => {
    const timer = new RestartableTimer();
    const first = vi.fn();
    const second = vi.fn();
    timer.start(100, first);
    vi.advanceTimersByTime(50);
    timer.start(100, second);
    vi.advanceTimersByTime(200);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("does nothing when cleared, or when cleared with nothing pending", () => {
    const timer = new RestartableTimer();
    const callback = vi.fn();
    timer.clear();
    timer.start(100, callback);
    timer.clear();
    vi.advanceTimersByTime(500);
    expect(callback).not.toHaveBeenCalled();
  });
});

describe("ThumbnailMaker", () => {
  const blob = new Uint8Array([1]) as unknown as Blob;

  it("makes nothing when there is no generator", async () => {
    expect(
      await new ThumbnailMaker(undefined, 1000, () => 0).maybeMake(snapshot, true),
    ).toBeUndefined();
  });

  it("throttles autosave previews but not forced ones", async () => {
    let now = 0;
    const generate = vi.fn().mockResolvedValue(blob);
    const maker = new ThumbnailMaker(generate, 10_000, () => now);
    now = 20_000;
    await maker.maybeMake(snapshot, false);
    maker.recordMade();
    now = 25_000;
    expect(await maker.maybeMake(snapshot, false)).toBeUndefined();
    expect(await maker.maybeMake(snapshot, true)).toBe(blob);
    now = 31_000;
    expect(await maker.maybeMake(snapshot, false)).toBe(blob);
  });

  it("swallows a failure so it can never block a save", async () => {
    const maker = new ThumbnailMaker(vi.fn().mockRejectedValue(new Error("boom")), 0, () => 0);
    expect(await maker.maybeMake(snapshot, true)).toBeUndefined();
  });
});
