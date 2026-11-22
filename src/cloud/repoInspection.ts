import { MARKER_PATH } from "../sync/repoPaths";
import { z } from "zod";
import { type GitHubClient, errorFrom } from "./GitHubClient";
import { repoPath } from "./repoApi";
import type { RepoRef } from "./repoSelection";

/**
 * What a repo holds, as far as syncing is concerned: nothing, already our library, only the
 * files GitHub adds to a new repo, or something else that must not be written into.
 */
export type RepoState = "empty" | "ours" | "adoptable" | "foreign";

const STARTER_FILES = /^(readme(\..*)?|license(\..*)?|\.gitignore)$/i;

/** Decides from the names at the top of the repo. */
export const classifyRoot = (names: readonly string[]): RepoState => {
  if (names.length === 0) return "empty";
  if (names.includes(MARKER_PATH)) return "ours";
  return names.every((name) => STARTER_FILES.test(name)) ? "adoptable" : "foreign";
};

const listingSchema = z.array(z.object({ name: z.string() }));

/** Looks at the top of the repo, so sync never writes into a repo that holds someone's code. */
export async function inspectRepo(client: GitHubClient, repo: RepoRef): Promise<RepoState> {
  const path = repoPath(repo, "/contents/");
  const response = await client.send(path);
  if (response.status === 404) return "empty";
  if (!response.ok) throw await errorFrom(response, path);
  return classifyRoot(listingSchema.parse(await response.json()).map((entry) => entry.name));
}
