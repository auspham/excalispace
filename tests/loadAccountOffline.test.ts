import { afterEach, describe, expect, it } from "vitest";
import type { TokenSource } from "../src/cloud/authClient";
import type { GitHubClient } from "../src/cloud/GitHubClient";
import { markSignedIn, writeLoginHint } from "../src/cloud/signInHint";
import { writeRepoSelection } from "../src/cloud/repoSelection";
import { loadAccount } from "../src/features/account/loadAccount";
import { NetworkError } from "../src/sync/RemoteStore";

afterEach(() => localStorage.clear());

const offline: TokenSource = {
  get: async () => {
    throw new NetworkError("offline");
  },
  invalidate() {},
};

describe("loadAccount with no network", () => {
  it("keeps showing the account and repo it remembered, so the app works offline as a signed in app", async () => {
    markSignedIn();
    writeLoginHint("auspham");
    writeRepoSelection({ owner: "auspham", name: "drawings" });
    expect(await loadAccount(offline, {} as GitHubClient)).toEqual({
      status: "ready",
      login: "auspham",
      repo: { owner: "auspham", name: "drawings" },
    });
  });

  it("says it is offline when nothing was remembered", async () => {
    markSignedIn();
    const state = await loadAccount(offline, {} as GitHubClient);
    expect(state).toMatchObject({ status: "error" });
    expect(state.status === "error" && state.message).toMatch(/offline/);
  });

  it("does not ask a browser that never signed in", async () => {
    expect(await loadAccount(offline, {} as GitHubClient)).toEqual({ status: "signed-out" });
  });
});
