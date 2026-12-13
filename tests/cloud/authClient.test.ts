import { describe, expect, it, vi } from "vitest";
import { SignedOutError, ServerTokenSource } from "../../src/cloud/authClient";
import { NetworkError, SessionEndedError } from "../../src/sync/RemoteStore";

const NOW = 1_000_000;
const answer = (expiresAt: number) =>
  new Response(JSON.stringify({ accessToken: "t1", expiresAt, login: "octocat" }));

describe("ServerTokenSource", () => {
  it("fetches a token once and reuses it while it has time left", async () => {
    const fetchFn = vi.fn(async () => answer(NOW + 3_600_000));
    const source = new ServerTokenSource(fetchFn as never, () => NOW);
    expect((await source.get()).accessToken).toBe("t1");
    await source.get();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("asks again when the token is about to expire, or after it was rejected", async () => {
    const fetchFn = vi.fn(async () => answer(NOW + 60_000));
    const source = new ServerTokenSource(fetchFn as never, () => NOW);
    await source.get();
    await source.get();
    expect(fetchFn).toHaveBeenCalledTimes(2);
    const long = vi.fn(async () => answer(NOW + 3_600_000));
    const other = new ServerTokenSource(long as never, () => NOW);
    await other.get();
    other.invalidate();
    await other.get();
    expect(long).toHaveBeenCalledTimes(2);
  });

  it("says signed out for a 401, and network error when the service is unreachable", async () => {
    const signedOut = new ServerTokenSource(
      (async () => new Response("{}", { status: 401 })) as never,
      () => NOW,
    );
    await expect(signedOut.get()).rejects.toBeInstanceOf(SignedOutError);
    // Sync recognises an ended session by this base class, since it cannot import the auth client.
    await expect(signedOut.get()).rejects.toBeInstanceOf(SessionEndedError);
    const down = new ServerTokenSource(
      (async () => Promise.reject(new TypeError("x"))) as never,
      () => NOW,
    );
    await expect(down.get()).rejects.toBeInstanceOf(NetworkError);
  });
});
