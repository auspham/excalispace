import { z } from "zod";
import type { CommitChange, RemoteStore } from "../sync/RemoteStore";
import { type GitHubClient, errorFrom } from "./GitHubClient";
import { commitChange } from "./githubCommit";
import { encodeFilePath, repoPath } from "./repoApi";
import type { RepoRef } from "./repoSelection";

const repoInfoSchema = z.object({ default_branch: z.string() });
const refSchema = z.object({ object: z.object({ sha: z.string() }) });

/** A library kept in a GitHub repo's default branch. */
export class GitHubRemoteStore implements RemoteStore {
  private branch: string | null = null;
  private lastHead: { etag: string; sha: string } | null = null;

  constructor(
    private readonly client: GitHubClient,
    private readonly repo: RepoRef,
  ) {}

  /**
   * Asks GitHub for the branch's latest commit. The answer is cached by its ETag, and asking again
   * with it costs nothing against the rate limit when nothing changed.
   */
  async readHead(): Promise<string | null> {
    const branch = await this.branchName();
    const path = repoPath(this.repo, `/git/ref/heads/${encodeFilePath(branch)}`);
    const known = this.lastHead;
    const response = await this.client.send(path, {
      headers: known ? { "If-None-Match": known.etag } : {},
    });
    if (response.status === 304 && known) return known.sha;
    // An empty repo has no branch yet. GitHub says 404 or 409 depending on the endpoint.
    if (response.status === 404 || response.status === 409) return null;
    if (!response.ok) throw await errorFrom(response, path);
    const sha = refSchema.parse(await response.json()).object.sha;
    this.lastHead = { etag: response.headers.get("ETag") ?? "", sha };
    return sha;
  }

  async readText(commit: string, path: string): Promise<string | null> {
    const url = repoPath(this.repo, `/contents/${encodeFilePath(path)}?ref=${commit}`);
    const response = await this.client.send(url, { accept: "application/vnd.github.raw+json" });
    if (response.status === 404) return null;
    if (!response.ok) throw await errorFrom(response, url);
    return response.text();
  }

  async commit(change: CommitChange): Promise<string> {
    return commitChange(this.client, this.repo, await this.branchName(), change);
  }

  private async branchName(): Promise<string> {
    this.branch ??= (
      await this.client.json(repoPath(this.repo, ""), repoInfoSchema)
    ).default_branch;
    return this.branch;
  }
}
