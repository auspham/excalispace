import type { AccessibleRepo } from "../../cloud/repoList";
import type { RepoRef } from "../../cloud/repoSelection";
import type { RepoState } from "../../cloud/repoInspection";
import type { SyncStatus } from "../../sync/syncStatus";

/** Where the user stands with GitHub: from signed out to syncing with a chosen repo. */
export type AccountState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | { status: "needs-install"; login: string }
  | { status: "choose-repo"; login: string; repos: AccessibleRepo[]; notice?: string }
  | { status: "ready"; login: string; repo: RepoRef };

const sameRepo = (a: RepoRef, b: RepoRef): boolean => a.owner === b.owner && a.name === b.name;

/**
 * Works out the state for a signed in user. A remembered repo is used only while the app is still
 * installed on it. With no repos at all the app has to be installed first, and otherwise the user
 * chooses one.
 */
export function resolveAccount(
  login: string,
  repos: readonly AccessibleRepo[],
  selected: RepoRef | null,
): AccountState {
  if (selected && repos.some((repo) => sameRepo(repo, selected))) {
    return { status: "ready", login, repo: selected };
  }
  if (repos.length === 0) return { status: "needs-install", login };
  return { status: "choose-repo", login, repos: [...repos] };
}

/**
 * The repo to connect without asking, when there is exactly one and it can be used. The user
 * already picked it on GitHub's install page, so asking again would be a pointless step.
 */
export const autoConnectTarget = (repos: readonly AccessibleRepo[]): AccessibleRepo | null =>
  repos.length === 1 && repos[0]?.isPrivate ? repos[0] : null;

/**
 * The account to show when GitHub cannot be reached, built from what was remembered: the username
 * and the repo. Sync then keeps trying and shows as offline, instead of the account disappearing.
 * Null when nothing useful is remembered.
 */
export const offlineAccount = (login: string | null, repo: RepoRef | null): AccountState | null =>
  login && repo ? { status: "ready", login, repo } : null;

/** Why a repo cannot be used, or null if it can. Drawings must stay private, and other people's code must stay untouched. */
export function repoProblem(repo: AccessibleRepo, contents: RepoState | null): string | null {
  if (!repo.isPrivate)
    return "This repository is public. Choose a private one so your drawings stay private.";
  if (contents === "foreign") {
    return "This repository already holds other files. Choose an empty private repository.";
  }
  return null;
}

/**
 * Whether the library is still waiting for its first sync, so drawings from the cloud may simply
 * not have arrived yet. That covers checking the account (only for a browser that has signed in
 * before), connecting the only available repo, and the first round of syncing. A failed or offline sync is not waiting, and neither is
 * a user who still has a step to take.
 */
export function isFirstSyncPending(
  state: AccountState,
  status: SyncStatus,
  hasSignedIn: boolean,
): boolean {
  if (state.status === "loading") return hasSignedIn;
  // The only repo is being connected on its own, which is part of the same wait.
  if (state.status === "choose-repo")
    return autoConnectTarget(state.repos) !== null && !state.notice;
  if (state.status !== "ready") return false;
  return status.lastSyncedAt === null && status.state !== "offline" && status.state !== "error";
}

/** The sentence under the sync switch: what is happening, in plain words. */
export function describeSync(status: SyncStatus): string {
  if (status.state === "syncing") return "Syncing...";
  if (status.state === "offline")
    return "Offline. Changes are kept here and uploaded when you are back online.";
  if (status.state === "error") return status.error ?? "Sync failed.";
  if (status.pending) return "Changes are waiting to be uploaded.";
  return status.lastSyncedAt === null ? "Not synced yet." : "Everything is synced.";
}

/** The save badge's styles, which the account badge reuses. */
export type BadgeTone = "saved" | "dirty" | "saving" | "error";

/** The cloud badge's wording and how it should look, using the save badge's styles. */
export function cloudBadge(status: SyncStatus): { label: string; tone: BadgeTone } {
  if (status.state === "syncing") return { label: "Syncing...", tone: "saving" };
  if (status.state === "error") return { label: "Sync failed", tone: "error" };
  if (status.state === "offline") return { label: "Offline", tone: "dirty" };
  return status.pending
    ? { label: "Not synced", tone: "dirty" }
    : { label: "Synced", tone: "saved" };
}

/** The editor bar's account pill: its wording, look and tooltip. */
export interface AccountBadge {
  label: string;
  tone: BadgeTone;
  title: string;
}

/**
 * The editor bar's account pill. Shows sync progress while a repo is connected, and an invitation
 * to sign in when signed out, since an ended session would otherwise leave nothing on screen.
 * Other states have a step to take in settings, so the pill stays hidden.
 */
export function accountBadge(state: AccountState, status: SyncStatus): AccountBadge | null {
  if (state.status === "signed-out") {
    return { label: "Sign in", tone: "dirty", title: "Sign in with GitHub to sync your drawings" };
  }
  if (state.status !== "ready") return null;
  const { label, tone } = cloudBadge(status);
  return { label, tone, title: `GitHub sync: ${label}` };
}
