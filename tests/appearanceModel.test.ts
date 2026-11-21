import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  parseSettings,
  resolveAppTheme,
  resolveCanvasTheme,
} from "../src/shared/appearanceModel";

describe("parseSettings", () => {
  it("defaults to following the system with a matching canvas", () => {
    expect(parseSettings(null, null)).toEqual({ app: "system", canvas: "match" });
  });

  it("reads stored settings", () => {
    expect(parseSettings(JSON.stringify({ app: "dark", canvas: "light" }), null)).toEqual({
      app: "dark",
      canvas: "light",
    });
  });

  it("migrates the legacy single theme value to the app theme", () => {
    expect(parseSettings(null, "dark")).toEqual({ app: "dark", canvas: "match" });
    expect(parseSettings(null, "light")).toEqual({ app: "light", canvas: "match" });
  });

  it("prefers stored settings over the legacy value", () => {
    expect(parseSettings(JSON.stringify({ app: "light", canvas: "dark" }), "dark")).toEqual({
      app: "light",
      canvas: "dark",
    });
  });

  it("ignores unknown legacy values", () => {
    expect(parseSettings(null, "purple")).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back per field when a stored value is invalid", () => {
    expect(parseSettings(JSON.stringify({ app: "nope", canvas: "dark" }), null)).toEqual({
      app: "system",
      canvas: "dark",
    });
    expect(parseSettings(JSON.stringify({ app: "dark", canvas: "system" }), null)).toEqual({
      app: "dark",
      canvas: "match",
    });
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
