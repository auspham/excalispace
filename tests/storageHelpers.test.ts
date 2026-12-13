import { describe, expect, it } from "vitest";
import { filesUsedByScene } from "../src/storage/local/drawingFiles";
import { file } from "./helpers";

describe("filesUsedByScene", () => {
  const stored = (id: string) => ({ drawingId: "d" as never, fileId: id, data: file(id) });

  it("combines stored and newly added images that the scene uses", () => {
    const used = filesUsedByScene([stored("f1")], { f2: file("f2") }, new Set(["f1", "f2"]));
    expect(used.map((item) => item.id).sort()).toEqual(["f1", "f2"]);
  });

  it("leaves out images the scene no longer references", () => {
    const used = filesUsedByScene([stored("f1"), stored("gone")], {}, new Set(["f1"]));
    expect(used.map((item) => item.id)).toEqual(["f1"]);
  });

  it("prefers the live copy when an image is both stored and in memory", () => {
    const live = { ...file("f1"), dataURL: "data:image/png;base64,LIVE" };
    const [used] = filesUsedByScene([stored("f1")], { f1: live as never }, new Set(["f1"]));
    expect(used?.dataURL).toBe("data:image/png;base64,LIVE");
  });
});
