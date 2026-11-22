import type { AccessibleRepo } from "../../../cloud/repoList";
import { RepoOption } from "./RepoOption";

interface RepoListProps {
  repos: readonly AccessibleRepo[];
  chosen: AccessibleRepo | null;
  onChoose: (repo: AccessibleRepo) => void;
}

/** The repositories to choose from, with the chosen one marked. */
export function RepoList({ repos, chosen, onChoose }: RepoListProps) {
  return (
    <ul className="repo-list">
      {repos.map((repo) => (
        <RepoOption
          key={`${repo.owner}/${repo.name}`}
          repo={repo}
          selected={chosen === repo}
          onSelect={() => onChoose(repo)}
        />
      ))}
    </ul>
  );
}
