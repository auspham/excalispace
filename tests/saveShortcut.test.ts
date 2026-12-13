import { describe, expect, it } from "vitest";
import { isSaveShortcut } from "../src/features/editor/saveShortcut";

const press = (key: string, overrides: Record<string, boolean> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...overrides,
});

describe("isSaveShortcut", () => {
  it("accepts Ctrl+S and Cmd+S", () => {
    expect(isSaveShortcut(press("s", { ctrlKey: true }))).toBe(true);
    expect(isSaveShortcut(press("s", { metaKey: true }))).toBe(true);
  });

  it("ignores the letter case, since Caps Lock changes it", () => {
    expect(isSaveShortcut(press("S", { ctrlKey: true }))).toBe(true);
  });

  it("rejects S on its own, and other keys with Ctrl", () => {
    expect(isSaveShortcut(press("s"))).toBe(false);
    expect(isSaveShortcut(press("a", { ctrlKey: true }))).toBe(false);
  });

  it("leaves Shift+Ctrl+S and Alt+Ctrl+S to Excalidraw and the browser", () => {
    expect(isSaveShortcut(press("s", { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isSaveShortcut(press("s", { ctrlKey: true, altKey: true }))).toBe(false);
  });
});
