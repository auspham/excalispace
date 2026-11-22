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
