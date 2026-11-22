import type { GitHubClient } from "../../cloud/GitHubClient";
import { inspectRepo } from "../../cloud/repoInspection";
import type { AccessibleRepo } from "../../cloud/repoList";
import { writeRepoSelection } from "../../cloud/repoSelection";
import { repoProblem } from "./accountModel";

/**
 * Checks a repo and remembers it as the sync target. Returns a message for the user when it cannot
 * be used, so nothing is written into a public repo or one that holds other people's files.
 */
export async function connectRepo(
  client: GitHubClient,
  repo: AccessibleRepo,
): Promise<string | null> {
  try {
    const problem = repoProblem(repo, await inspectRepo(client, repo));
    if (problem) return problem;
    writeRepoSelection({ owner: repo.owner, name: repo.name });
    return null;
  } catch {
    return "Could not check this repository. Try again.";
  }
}
