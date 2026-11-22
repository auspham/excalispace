import { describe, expect, it } from "vitest";
import { mapLimit } from "../../src/shared/mapLimit";
import { Signal } from "../../src/shared/Signal";
import { gitBlobSha } from "../../src/sync/gitSha";
import { parseLibrary, serializeLibrary } from "../../src/sync/remoteLibrary";
import { drawing, folder, library } from "./records";

describe("gitBlobSha", () => {
  it("matches what git computes for the same file", async () => {
    expect(await gitBlobSha("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
    expect(await gitBlobSha("")).toBe("e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
  });

  it("counts bytes, not characters", async () => {
    expect(await gitBlobSha("é")).not.toBe(await gitBlobSha("e"));
  });
});

describe("mapLimit", () => {
  it("returns results in order and never runs more than the limit at once", async () => {
    let running = 0;
    let peak = 0;
    const results = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running -= 1;
      return n * 2;
    });
    expect(results).toEqual([2, 4, 6, 8, 10, 12]);
    expect(peak).toBe(2);
  });

  it("handles no items", async () => {
    expect(await mapLimit([], 3, async (n) => n)).toEqual([]);
  });
});

describe("Signal", () => {
  it("tells subscribers only when the value really changes", () => {
    const signal = new Signal(1);
    let calls = 0;
    signal.subscribe(() => calls++);
    signal.set(1);
    signal.set(2);
    expect(calls).toBe(1);
    expect(signal.get()).toBe(2);
  });
});

describe("library file", () => {
  it("gives the same text for the same library whatever the order, so commits stay small", () => {
    const one = library({
      drawings: [drawing("b"), drawing("a")],
      folders: [folder("y"), folder("x")],
    });
    const two = library({
      drawings: [drawing("a"), drawing("b")],
      folders: [folder("x"), folder("y")],
    });
    expect(serializeLibrary(one)).toBe(serializeLibrary(two));
  });

  it("reads back what it wrote, and refuses anything else", () => {
    const original = library({ drawings: [drawing("a")] });
    expect(parseLibrary(serializeLibrary(original))).toEqual(original);
    expect(() => parseLibrary("{}")).toThrow(/not a valid library/);
    expect(() => parseLibrary("nope")).toThrow(/not a valid library/);
  });
});
