import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GitHubClient } from "../../src/cloud/GitHubClient";
import { GitHubRemoteStore } from "../../src/cloud/GitHubRemoteStore";
import { appState, filesOf, image, rect } from "../helpers";
import { makeDevice, tick } from "../sync/device";
import { FakeGitHub } from "./fakeGitHub";

vi.mock("@excalidraw/excalidraw", async () => (await import("../excalidrawMock")).excalidrawMock);

const tokens = {
  get: async () => ({ accessToken: "t", expiresAt: 1e15, login: "me" }),
  invalidate() {},
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-01T00:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("two devices syncing through the GitHub API", () => {
  it("shares a drawing with an image, then a deletion, through git commits", async () => {
    const github = new FakeGitHub();
    const remote = () =>
      new GitHubRemoteStore(new GitHubClient(tokens, github.fetch as typeof fetch), {
        owner: "me",
        name: "notes",
      });
    const a = await makeDevice(remote());
    const b = await makeDevice(remote());
    const meta = await a.repo.create("Pic", {
      elements: [image("i", "f1"), rect("r")],
      appState: appState(),
      files: filesOf("f1"),
    });
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(a.engine.status.get().state).toBe("idle");
    expect(Object.keys((await b.repo.get(meta.id))?.files ?? {})).toEqual(["f1"]);
    expect([...github.files().keys()].sort()).toEqual(
      [
        "excalispace.json",
        `drawings/${meta.id}/files/f1.json`,
        `drawings/${meta.id}/scene.excalidraw`,
        "library.json",
      ].sort(),
    );
    tick();
    await b.repo.trash(meta.id);
    await b.repo.delete(meta.id);
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(await a.repo.getMeta(meta.id)).toBeNull();
    expect([...github.files().keys()].sort()).toEqual(["excalispace.json", "library.json"]);
  });
});
