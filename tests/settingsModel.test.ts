import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  parseSettings,
  resolveAppTheme,
  resolveCanvasTheme,
} from "../src/shared/settingsModel";

describe("parseSettings", () => {
  it("defaults to following the system with a matching canvas", () => {
    expect(parseSettings(null)).toEqual({
      app: "system",
      canvas: "match",
      uiSize: "default",
      sort: "created",
    });
  });

  it("reads stored settings", () => {
    expect(parseSettings(JSON.stringify({ app: "dark", canvas: "light", sort: "name" }))).toEqual({
      app: "dark",
      canvas: "light",
      uiSize: "default",
      sort: "name",
    });
  });

  it("falls back per field when a stored value is invalid", () => {
    expect(parseSettings(JSON.stringify({ app: "nope", canvas: "dark" }))).toEqual({
      ...DEFAULT_SETTINGS,
      canvas: "dark",
    });
    expect(parseSettings(JSON.stringify({ app: "dark", canvas: "system" }))).toEqual({
      ...DEFAULT_SETTINGS,
      app: "dark",
    });
    expect(parseSettings(JSON.stringify({ sort: "random" })).sort).toBe("created");
  });

  it("survives corrupted or non-object storage", () => {
    expect(parseSettings("{not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("42")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("null")).toEqual(DEFAULT_SETTINGS);
  });
});

describe("resolveAppTheme", () => {
  it("follows the system only when set to system", () => {
    expect(resolveAppTheme("system", true)).toBe("dark");
    expect(resolveAppTheme("system", false)).toBe("light");
    expect(resolveAppTheme("light", true)).toBe("light");
    expect(resolveAppTheme("dark", false)).toBe("dark");
  });
});

describe("resolveCanvasTheme", () => {
  it("matches the app theme unless overridden", () => {
    expect(resolveCanvasTheme("match", "dark")).toBe("dark");
    expect(resolveCanvasTheme("match", "light")).toBe("light");
    expect(resolveCanvasTheme("light", "dark")).toBe("light");
    expect(resolveCanvasTheme("dark", "light")).toBe("dark");
  });
});

describe("interface size", () => {
  it("defaults to the normal size", () => {
    expect(parseSettings(null).uiSize).toBe("default");
  });

  it("reads a stored size", () => {
    expect(parseSettings(JSON.stringify({ uiSize: "larger" })).uiSize).toBe("larger");
  });

  it("falls back to the normal size for an unknown value, and for settings saved before it existed", () => {
    expect(parseSettings(JSON.stringify({ uiSize: "huge" })).uiSize).toBe("default");
    expect(parseSettings(JSON.stringify({ app: "dark" })).uiSize).toBe("default");
  });
});
