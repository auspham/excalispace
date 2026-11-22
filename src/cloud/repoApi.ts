import type { RepoRef } from "./repoSelection";

/** A path in GitHub's API for this repo, such as `/repos/octocat/notes/git/commits/abc`. */
export const repoPath = (repo: RepoRef, suffix: string): string =>
  `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}${suffix}`;

/** A file path made safe for a URL, keeping the slashes between folders. */
export const encodeFilePath = (path: string): string =>
  path.split("/").map(encodeURIComponent).join("/");
