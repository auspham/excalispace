import { describe, expect, it } from "vitest";
import { type DrawingMeta, sortDrawings } from "../src/domain/drawing";

const drawing = (name: string, createdAt: number, updatedAt: number): DrawingMeta =>
  ({ id: name, name, createdAt, updatedAt }) as unknown as DrawingMeta;

const items = [drawing("b2", 1, 30), drawing("a10", 3, 10), drawing("a2", 2, 20)];

describe("sortDrawings", () => {
  it("sorts newest created first", () => {
    expect(sortDrawings(items, "created").map((d) => d.name)).toEqual(["a10", "a2", "b2"]);
  });

  it("sorts most recently modified first", () => {
    expect(sortDrawings(items, "modified").map((d) => d.name)).toEqual(["b2", "a2", "a10"]);
  });

  it("sorts by name using natural number order", () => {
    expect(sortDrawings(items, "name").map((d) => d.name)).toEqual(["a2", "a10", "b2"]);
  });

  it("does not mutate its input", () => {
    const copy = [...items];
    sortDrawings(items, "name");
    expect(items).toEqual(copy);
  });
});
