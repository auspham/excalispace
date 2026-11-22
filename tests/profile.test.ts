import { describe, expect, it } from "vitest";
import { firstNameOf } from "../src/cloud/profile";

describe("firstNameOf", () => {
  it("takes the first word of the profile name", () => {
    expect(firstNameOf("Austin Pham", "auspham")).toBe("Austin");
    expect(firstNameOf("  Austin   Pham ", "auspham")).toBe("Austin");
  });

  it("falls back to the username when there is no usable name", () => {
    expect(firstNameOf(null, "auspham")).toBe("auspham");
    expect(firstNameOf("   ", "auspham")).toBe("auspham");
  });
});
