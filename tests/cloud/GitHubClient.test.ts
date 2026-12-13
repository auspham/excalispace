import { describe, expect, it } from "vitest";
import { errorFrom } from "../../src/cloud/GitHubClient";

const failed = (body: string) => errorFrom(new Response(body, { status: 422 }), "/repos/me/x");

describe("GitHub error message", () => {
  it("carries the reason GitHub gave", async () => {
    const error = await failed(JSON.stringify({ message: "Validation Failed", errors: [] }));
    expect(error.message).toBe("GitHub 422 on /repos/me/x: Validation Failed");
  });

  it.each(["<html>Bad gateway</html>", "null", "{}", '{"message":42}'])(
    "says the request failed when the body %s holds no reason",
    async (body) => {
      expect((await failed(body)).message).toBe("GitHub 422 on /repos/me/x: request failed");
    },
  );
});
