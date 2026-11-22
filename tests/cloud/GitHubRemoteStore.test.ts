import { beforeEach, describe, expect, it, vi } from "vitest";
import { GitHubClient, GitHubError } from "../../src/cloud/GitHubClient";
import { GitHubRemoteStore } from "../../src/cloud/GitHubRemoteStore";
import { classifyRoot } from "../../src/cloud/repoInspection";
import { listAccessibleRepos } from "../../src/cloud/repoList";
import { HeadMovedError, NetworkError } from "../../src/sync/RemoteStore";
import { FakeGitHub } from "./fakeGitHub";

const REPO = { owner: "octocat", name: "notes" };
let github: FakeGitHub;
let invalidated: number;
let store: GitHubRemoteStore;

const clientFor = (fake: FakeGitHub) =>
  new GitHubClient(
    {
      get: async () => ({ accessToken: "token", expiresAt: Date.now() + 1e9, login: "octocat" }),
      invalidate: () => invalidated++,
    },
    fake.fetch as typeof fetch,
  );

beforeEach(() => {
  github = new FakeGitHub();
  invalidated = 0;
  store = new GitHubRemoteStore(clientFor(github), REPO);
});

describe("reading", () => {
  it("has no head and no files in an empty repo", async () => {
    expect(await store.readHead()).toBeNull();
  });

  it("reads a file at a commit, and says null for one that is not there", async () => {
    const commit = await store.commit({
      baseCommit: null,
      message: "m",
      writes: [{ path: "a/b.txt", content: "hi" }],
      deletes: [],
    });
    expect(await store.readText(commit, "a/b.txt")).toBe("hi");
    expect(await store.readText(commit, "missing.txt")).toBeNull();
  });

  it("asks for the head with the ETag it was given, which is free when nothing changed", async () => {
    await store.commit({ baseCommit: null, message: "m", writes: [], deletes: [] });
    const first = await store.readHead();
    expect(await store.readHead()).toBe(first);
    expect(github.calls.filter((call) => call.includes("/git/ref/")).length).toBe(2);
  });
});

describe("committing", () => {
  it("makes the first commit in an empty repo, with the marker file and the changes", async () => {
    await store.commit({
      baseCommit: null,
      message: "first",
      writes: [{ path: "library.json", content: "{}" }],
      deletes: [],
    });
    expect([...github.files().keys()].sort()).toEqual(["excalispace.json", "library.json"]);
  });

  it("adds, changes and removes files in one commit", async () => {
    const first = await store.commit({
      baseCommit: null,
      message: "1",
      writes: [
        { path: "a", content: "1" },
        { path: "b", content: "1" },
      ],
      deletes: [],
    });
    const second = await store.commit({
      baseCommit: first,
      message: "2",
      writes: [{ path: "a", content: "2" }],
      deletes: ["b"],
    });
    expect(github.files().get("a")).toBe("2");
    expect(github.files().has("b")).toBe(false);
    expect(github.commits.get(second)?.parent).toBe(first);
  });

  it("skips deleting a file that is not there, which GitHub would reject", async () => {
    const first = await store.commit({ baseCommit: null, message: "1", writes: [], deletes: [] });
    await expect(
      store.commit({ baseCommit: first, message: "2", writes: [], deletes: ["ghost"] }),
    ).resolves.toBeTruthy();
  });

  it("reports that the head moved when another commit landed first", async () => {
    const first = await store.commit({ baseCommit: null, message: "1", writes: [], deletes: [] });
    await store.commit({ baseCommit: first, message: "other device", writes: [], deletes: [] });
    await expect(
      store.commit({ baseCommit: first, message: "late", writes: [], deletes: [] }),
    ).rejects.toBeInstanceOf(HeadMovedError);
  });

  it("reports that the head moved when two devices make the first commit together", async () => {
    await store.commit({ baseCommit: null, message: "1", writes: [], deletes: [] });
    await expect(
      store.commit({ baseCommit: null, message: "2", writes: [], deletes: [] }),
    ).rejects.toBeInstanceOf(HeadMovedError);
  });
});

describe("talking to GitHub", () => {
  it("replaces a token GitHub rejects and tries once more", async () => {
    github.rejectTokensOnce = 1;
    expect(await store.readHead()).toBeNull();
    expect(invalidated).toBe(1);
  });

  it("does not loop when the token keeps being rejected", async () => {
    github.rejectTokensOnce = 5;
    await expect(store.readHead()).rejects.toBeInstanceOf(GitHubError);
    expect(invalidated).toBe(1);
  });

  it("turns an unreachable GitHub into a network error", async () => {
    github.offline = true;
    await expect(store.readHead()).rejects.toBeInstanceOf(NetworkError);
  });
});

describe("repo access", () => {
  it("lists the repos the app is installed on, across installations", async () => {
    const fetchStub = vi.fn(async (url: string) => {
      const body = url.includes("/user/installations?")
        ? { installations: [{ id: 1 }, { id: 2 }] }
        : {
            repositories: [
              {
                name: url.includes("/1/") ? "a" : "b",
                private: url.includes("/1/"),
                owner: { login: "me" },
              },
            ],
          };
      return new Response(JSON.stringify(body));
    });
    const client = new GitHubClient(
      { get: async () => ({ accessToken: "t", expiresAt: 1e15, login: "me" }), invalidate() {} },
      fetchStub as never,
    );
    expect(await listAccessibleRepos(client)).toEqual([
      { owner: "me", name: "a", isPrivate: true },
      { owner: "me", name: "b", isPrivate: false },
    ]);
  });

  it("tells a fresh repo, our library, and someone's code apart", () => {
    expect(classifyRoot([])).toBe("empty");
    expect(classifyRoot(["excalispace.json", "library.json", "drawings"])).toBe("ours");
    expect(classifyRoot(["README.md", "LICENSE", ".gitignore"])).toBe("adoptable");
    expect(classifyRoot(["README.md", "package.json", "src"])).toBe("foreign");
  });
});
