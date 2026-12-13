import { z } from "zod";
import { parseJson } from "../shared/json";

/** The repo the library syncs to. */
const repoSchema = z.object({ owner: z.string(), name: z.string() });
export type RepoRef = z.infer<typeof repoSchema>;

const KEY = "excalispace:repo";

export const repoFullName = (repo: RepoRef): string => `${repo.owner}/${repo.name}`;

/** The chosen repo, or null if none was chosen or storage is unavailable. */
export function readRepoSelection(): RepoRef | null {
  try {
    return repoSchema.safeParse(parseJson(localStorage.getItem(KEY) ?? "")).data ?? null;
  } catch {
    return null;
  }
}

/** Remembers the chosen repo, or forgets it when given null. */
export function writeRepoSelection(repo: RepoRef | null): void {
  try {
    if (repo) localStorage.setItem(KEY, JSON.stringify(repo));
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

const SYNCED_KEY = "excalispace:synced-repo";

/** Whether the library was last synced to a different repo than this one. Never synced counts as the same. */
export function isDifferentFromSyncedRepo(repo: RepoRef): boolean {
  try {
    const last = repoSchema.safeParse(parseJson(localStorage.getItem(SYNCED_KEY) ?? "")).data;
    return last !== undefined && repoFullName(last) !== repoFullName(repo);
  } catch {
    return false;
  }
}

/** Remembers the repo the library is synced to. It outlives disconnecting, so reconnecting to the same repo carries on. */
export function writeSyncedRepo(repo: RepoRef): void {
  try {
    localStorage.setItem(SYNCED_KEY, JSON.stringify({ owner: repo.owner, name: repo.name }));
  } catch {
    return;
  }
}
