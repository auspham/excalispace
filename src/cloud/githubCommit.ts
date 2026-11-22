import { z } from "zod";
import { MARKER_CONTENT, MARKER_PATH } from "../sync/repoPaths";
import { type CommitChange, HeadMovedError } from "../sync/RemoteStore";
import { type GitHubClient, errorFrom } from "./GitHubClient";
import { encodeFilePath, repoPath } from "./repoApi";
import type { RepoRef } from "./repoSelection";

const shaSchema = z.object({ sha: z.string() });
const commitSchema = z.object({ tree: shaSchema });
const treeListSchema = z.object({
  tree: z.array(z.object({ path: z.string() })),
  truncated: z.boolean(),
});
const createdSchema = z.object({ commit: shaSchema });

/**
 * An empty repo has no commit to build on, and GitHub's git API does not work on one. Adding a file
 * through the contents API makes the first commit, and the marker file is a good first file.
 */
async function createFirstCommit(client: GitHubClient, repo: RepoRef): Promise<string> {
  const path = repoPath(repo, `/contents/${encodeFilePath(MARKER_PATH)}`);
  const response = await client.send(path, {
    method: "PUT",
    body: { message: "chore(sync): initialize", content: btoa(MARKER_CONTENT) },
  });
  // Another device made the first commit at the same moment.
  if (response.status === 422 || response.status === 409) throw new HeadMovedError();
  if (!response.ok) throw await errorFrom(response, path);
  return createdSchema.parse(await response.json()).commit.sha;
}

/**
 * Deleting a path that is not there makes GitHub reject the whole tree, so only paths that exist in
 * the base tree are deleted. If the listing is cut short the list is used as it is.
 */
async function existingPaths(
  client: GitHubClient,
  repo: RepoRef,
  treeSha: string,
  paths: readonly string[],
): Promise<string[]> {
  if (paths.length === 0) return [];
  const listing = await client.json(
    repoPath(repo, `/git/trees/${treeSha}?recursive=1`),
    treeListSchema,
  );
  if (listing.truncated) return [...paths];
  const present = new Set(listing.tree.map((entry) => entry.path));
  return paths.filter((path) => present.has(path));
}

async function moveBranch(client: GitHubClient, repo: RepoRef, branch: string, sha: string) {
  const path = repoPath(repo, `/git/refs/heads/${encodeFilePath(branch)}`);
  const response = await client.send(path, { method: "PATCH", body: { sha, force: false } });
  // 422 means the branch moved on, so this commit is no longer a fast-forward.
  if (response.status === 422) throw new HeadMovedError();
  if (!response.ok) throw await errorFrom(response, path);
}

/**
 * Makes one commit holding every change, through git's tree API: one tree, one commit, one
 * branch update. The update is refused unless it is a fast-forward, so a commit from another
 * device is never overwritten.
 */
export async function commitChange(
  client: GitHubClient,
  repo: RepoRef,
  branch: string,
  change: CommitChange,
): Promise<string> {
  const base = change.baseCommit ?? (await createFirstCommit(client, repo));
  const { tree: baseTree } = await client.json(
    repoPath(repo, `/git/commits/${base}`),
    commitSchema,
  );
  const deletes = await existingPaths(client, repo, baseTree.sha, change.deletes);
  const entry = { mode: "100644", type: "blob" };
  const tree = await client.json(repoPath(repo, "/git/trees"), shaSchema, {
    method: "POST",
    body: {
      base_tree: baseTree.sha,
      tree: [
        ...change.writes.map((write) => ({ ...entry, path: write.path, content: write.content })),
        ...deletes.map((path) => ({ ...entry, path, sha: null })),
      ],
    },
  });
  const commit = await client.json(repoPath(repo, "/git/commits"), shaSchema, {
    method: "POST",
    body: { message: change.message, tree: tree.sha, parents: [base] },
  });
  await moveBranch(client, repo, branch, commit.sha);
  return commit.sha;
}
