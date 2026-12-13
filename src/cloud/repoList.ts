import { z } from "zod";
import type { GitHubClient } from "./GitHubClient";
import type { RepoRef } from "./repoSelection";

const installationsSchema = z.object({ installations: z.array(z.object({ id: z.number() })) });
const reposSchema = z.object({
  repositories: z.array(
    z.object({ name: z.string(), private: z.boolean(), owner: z.object({ login: z.string() }) }),
  ),
});

/** A repo the user has given the app access to. */
export interface AccessibleRepo extends RepoRef {
  isPrivate: boolean;
}

/**
 * The repos the GitHub App is installed on for this user. GitHub lets the user pick "only select
 * repositories" when installing, so this is exactly the repos they chose to share, and no others.
 */
export async function listAccessibleRepos(client: GitHubClient): Promise<AccessibleRepo[]> {
  const { installations } = await client.json(
    "/user/installations?per_page=100",
    installationsSchema,
  );
  const lists = await Promise.all(
    installations.map((installation) =>
      client.json(`/user/installations/${installation.id}/repositories?per_page=100`, reposSchema),
    ),
  );
  return lists
    .flatMap((list) => list.repositories)
    .map((repo) => ({ owner: repo.owner.login, name: repo.name, isPrivate: repo.private }));
}
