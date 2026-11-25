import { describe, expect, it } from "vitest";
import {
  accountBadge,
  autoConnectTarget,
  cloudBadge,
  describeSync,
  isFirstSyncPending,
  offlineAccount,
  repoProblem,
  resolveAccount,
} from "../src/features/account/accountModel";
import { INITIAL_SYNC_STATUS } from "../src/sync/syncStatus";

const priv = { owner: "me", name: "notes", isPrivate: true };
const pub = { owner: "me", name: "site", isPrivate: false };

describe("resolveAccount", () => {
  it("needs the app installed when it can see no repository", () => {
    expect(resolveAccount("me", [], null)).toEqual({ status: "needs-install", login: "me" });
  });

  it("lets the user choose when there are repositories and none was chosen", () => {
    expect(resolveAccount("me", [priv, pub], null)).toEqual({
      status: "choose-repo",
      login: "me",
      repos: [priv, pub],
    });
  });

  it("uses the remembered repository while the app can still see it", () => {
    expect(resolveAccount("me", [priv], { owner: "me", name: "notes" })).toEqual({
      status: "ready",
      login: "me",
      repo: { owner: "me", name: "notes" },
    });
  });

  it("asks again when the remembered repository is no longer shared with the app", () => {
    expect(resolveAccount("me", [priv], { owner: "me", name: "gone" }).status).toBe("choose-repo");
    expect(resolveAccount("me", [], { owner: "me", name: "gone" }).status).toBe("needs-install");
  });
});

describe("repoProblem", () => {
  it("allows an empty or already used private repository", () => {
    for (const contents of ["empty", "ours", "adoptable"] as const)
      expect(repoProblem(priv, contents)).toBeNull();
  });

  it("refuses a public repository, so drawings stay private", () => {
    expect(repoProblem(pub, "empty")).toMatch(/public/);
  });

  it("refuses a repository that holds other files, so nobody's code is touched", () => {
    expect(repoProblem(priv, "foreign")).toMatch(/other files/);
  });
});

describe("describing sync", () => {
  it("says what is going on in plain words", () => {
    expect(describeSync({ ...INITIAL_SYNC_STATUS, state: "syncing" })).toBe("Syncing...");
    expect(describeSync({ ...INITIAL_SYNC_STATUS, state: "offline" })).toMatch(/Offline/);
    expect(describeSync({ ...INITIAL_SYNC_STATUS, state: "error", error: "Boom" })).toBe("Boom");
    expect(describeSync({ ...INITIAL_SYNC_STATUS, pending: true })).toMatch(/waiting/);
    expect(describeSync(INITIAL_SYNC_STATUS)).toBe("Not synced yet.");
    expect(describeSync({ ...INITIAL_SYNC_STATUS, lastSyncedAt: 1 })).toBe("Everything is synced.");
  });

  it("shows the badge in the save badge's colours", () => {
    expect(cloudBadge({ ...INITIAL_SYNC_STATUS, state: "syncing" }).tone).toBe("saving");
    expect(cloudBadge({ ...INITIAL_SYNC_STATUS, state: "error" }).tone).toBe("error");
    expect(cloudBadge({ ...INITIAL_SYNC_STATUS, state: "offline" }).tone).toBe("dirty");
    expect(cloudBadge({ ...INITIAL_SYNC_STATUS, pending: true })).toEqual({
      label: "Not synced",
      tone: "dirty",
    });
    expect(cloudBadge(INITIAL_SYNC_STATUS)).toEqual({ label: "Synced", tone: "saved" });
  });
});

describe("accountBadge", () => {
  it("invites a signed out user to sign in", () => {
    expect(accountBadge({ status: "signed-out" }, INITIAL_SYNC_STATUS)).toMatchObject({
      label: "Sign in",
      tone: "dirty",
    });
  });

  it("shows sync progress while a repo is connected", () => {
    const ready = { status: "ready" as const, login: "me", repo: { owner: "me", name: "notes" } };
    const failed = { ...INITIAL_SYNC_STATUS, state: "error" as const };
    expect(accountBadge(ready, failed)).toEqual({
      ...cloudBadge(failed),
      title: "GitHub sync: Sync failed",
    });
  });

  it("stays hidden while the account loads or has a step to take", () => {
    expect(accountBadge({ status: "loading" }, INITIAL_SYNC_STATUS)).toBeNull();
    expect(accountBadge({ status: "needs-install", login: "me" }, INITIAL_SYNC_STATUS)).toBeNull();
    expect(accountBadge({ status: "error", message: "x" }, INITIAL_SYNC_STATUS)).toBeNull();
  });
});

describe("autoConnectTarget", () => {
  it("connects a single usable repo without asking", () => {
    expect(autoConnectTarget([priv])).toEqual(priv);
  });

  it("asks when there is a choice, or when the only repo cannot be used", () => {
    expect(autoConnectTarget([priv, { ...priv, name: "more" }])).toBeNull();
    expect(autoConnectTarget([pub])).toBeNull();
    expect(autoConnectTarget([])).toBeNull();
  });
});

describe("offlineAccount", () => {
  it("shows the remembered account as connected, so sync keeps trying and shows as offline", () => {
    expect(offlineAccount("me", { owner: "me", name: "notes" })).toEqual({
      status: "ready",
      login: "me",
      repo: { owner: "me", name: "notes" },
    });
  });

  it("has nothing to show when the username or the repo was never remembered", () => {
    expect(offlineAccount(null, { owner: "me", name: "notes" })).toBeNull();
    expect(offlineAccount("me", null)).toBeNull();
  });
});

describe("isFirstSyncPending", () => {
  const ready = { status: "ready", login: "me", repo: { owner: "me", name: "notes" } } as const;

  it("waits while a returning user's account is being checked, but not for someone who never signed in", () => {
    expect(isFirstSyncPending({ status: "loading" }, INITIAL_SYNC_STATUS, true)).toBe(true);
    expect(isFirstSyncPending({ status: "loading" }, INITIAL_SYNC_STATUS, false)).toBe(false);
  });

  it("waits through the first sync of a connected repo, from before it starts until it finishes", () => {
    expect(isFirstSyncPending(ready, INITIAL_SYNC_STATUS, true)).toBe(true);
    expect(isFirstSyncPending(ready, { ...INITIAL_SYNC_STATUS, state: "syncing" }, true)).toBe(
      true,
    );
    expect(isFirstSyncPending(ready, { ...INITIAL_SYNC_STATUS, lastSyncedAt: 1 }, true)).toBe(
      false,
    );
  });

  it("stops waiting when the first sync failed or the device is offline, so the page is not stuck", () => {
    expect(isFirstSyncPending(ready, { ...INITIAL_SYNC_STATUS, state: "offline" }, true)).toBe(
      false,
    );
    expect(
      isFirstSyncPending(ready, { ...INITIAL_SYNC_STATUS, state: "error", error: "x" }, true),
    ).toBe(false);
  });

  it("does not wait while the user has a step to take, or is signed out", () => {
    expect(isFirstSyncPending({ status: "signed-out" }, INITIAL_SYNC_STATUS, true)).toBe(false);
    expect(
      isFirstSyncPending({ status: "needs-install", login: "me" }, INITIAL_SYNC_STATUS, true),
    ).toBe(false);
    expect(isFirstSyncPending({ status: "error", message: "x" }, INITIAL_SYNC_STATUS, true)).toBe(
      false,
    );
  });
});

describe("isFirstSyncPending while the only repo connects itself", () => {
  it("keeps waiting, but shows the choice again if that repo was refused", () => {
    const only = { owner: "me", name: "notes", isPrivate: true };
    const choosing = { status: "choose-repo" as const, login: "me", repos: [only] };
    expect(isFirstSyncPending(choosing, INITIAL_SYNC_STATUS, true)).toBe(true);
    expect(isFirstSyncPending({ ...choosing, notice: "nope" }, INITIAL_SYNC_STATUS, true)).toBe(
      false,
    );
    expect(
      isFirstSyncPending(
        { ...choosing, repos: [only, { ...only, name: "b" }] },
        INITIAL_SYNC_STATUS,
        true,
      ),
    ).toBe(false);
  });
});
