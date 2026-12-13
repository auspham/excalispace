import { describe, expect, it } from "vitest";
import { keyToAction, stepIndex } from "../src/features/presentation/presentationModel";

describe("keyToAction", () => {
  it("maps forward keys to next", () => {
    for (const key of ["ArrowRight", "ArrowDown", "PageDown", "Enter", " "]) {
      expect(keyToAction({ key })).toBe("next");
    }
  });

  it("maps backward keys to prev, and shift+space goes back", () => {
    for (const key of ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"]) {
      expect(keyToAction({ key })).toBe("prev");
    }
    expect(keyToAction({ key: " ", shiftKey: true })).toBe("prev");
  });

  it("maps jump, exit and laser keys", () => {
    expect(keyToAction({ key: "Home" })).toBe("first");
    expect(keyToAction({ key: "End" })).toBe("last");
    expect(keyToAction({ key: "Escape" })).toBe("exit");
    expect(keyToAction({ key: "l" })).toBe("laser");
    expect(keyToAction({ key: "L" })).toBe("laser");
  });

  it("ignores unrelated keys and keys with modifiers", () => {
    expect(keyToAction({ key: "a" })).toBeNull();
    expect(keyToAction({ key: "ArrowRight", ctrlKey: true })).toBeNull();
    expect(keyToAction({ key: "ArrowRight", metaKey: true })).toBeNull();
    expect(keyToAction({ key: "l", altKey: true })).toBeNull();
  });
});

describe("stepIndex", () => {
  it("moves within bounds", () => {
    expect(stepIndex(0, 1, 3)).toBe(1);
    expect(stepIndex(2, -1, 3)).toBe(1);
  });

  it("clamps at both ends", () => {
    expect(stepIndex(0, -1, 3)).toBe(0);
    expect(stepIndex(2, 1, 3)).toBe(2);
  });

  it("stays at zero when there are no slides", () => {
    expect(stepIndex(0, 1, 0)).toBe(0);
    expect(stepIndex(0, 1, 1)).toBe(0);
  });
});
