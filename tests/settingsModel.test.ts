import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  parseSettings,
  resolveAppTheme,
  resolveCanvasTheme,
} from "../src/shared/settingsModel";

describe("parseSettings", () => {
  it("defaults to following the system with a matching canvas", () => {
    expect(parseSettings(null, null)).toEqual({
      app: "system",
      canvas: "match",
      uiSize: "default",
      sort: "created",
    });
  });

  it("reads stored settings", () => {
    expect(
      parseSettings(JSON.stringify({ app: "dark", canvas: "light", sort: "name" }), null),
    ).toEqual({ app: "dark", canvas: "light", uiSize: "default", sort: "name" });
  });

  it("migrates the legacy single theme value to the app theme", () => {
    expect(parseSettings(null, "dark")).toEqual({ ...DEFAULT_SETTINGS, app: "dark" });
    expect(parseSettings(null, "light")).toEqual({ ...DEFAULT_SETTINGS, app: "light" });
  });

  it("prefers stored settings over the legacy value", () => {
    expect(parseSettings(JSON.stringify({ app: "light", canvas: "dark" }), "dark")).toEqual({
      ...DEFAULT_SETTINGS,
      app: "light",
      canvas: "dark",
    });
  });

  it("ignores unknown legacy values", () => {
    expect(parseSettings(null, "purple")).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back per field when a stored value is invalid", () => {
    expect(parseSettings(JSON.stringify({ app: "nope", canvas: "dark" }), null)).toEqual({
      ...DEFAULT_SETTINGS,
      canvas: "dark",
    });
    expect(parseSettings(JSON.stringify({ app: "dark", canvas: "system" }), null)).toEqual({
      ...DEFAULT_SETTINGS,
      app: "dark",
    });
    expect(parseSettings(JSON.stringify({ sort: "random" }), null).sort).toBe("created");
  });

  it("survives corrupted or non-object storage", () => {
    expect(parseSettings("{not json", null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("42", null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("null", null)).toEqual(DEFAULT_SETTINGS);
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
    expect(parseSettings(null, null).uiSize).toBe("default");
  });

  it("reads a stored size", () => {
    expect(parseSettings(JSON.stringify({ uiSize: "larger" }), null).uiSize).toBe("larger");
  });

  it("falls back to the normal size for an unknown value, and for settings saved before it existed", () => {
    expect(parseSettings(JSON.stringify({ uiSize: "huge" }), null).uiSize).toBe("default");
    expect(parseSettings(JSON.stringify({ app: "dark" }), null).uiSize).toBe("default");
  });
});
