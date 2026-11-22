import { Lock } from "lucide-react";
import type { AccessibleRepo } from "../../../cloud/repoList";
import { repoFullName } from "../../../cloud/repoSelection";
import { classNames } from "../../../shared/classNames";

interface RepoOptionProps {
  repo: AccessibleRepo;
  selected: boolean;
  onSelect: () => void;
}

/** One repository to choose. Public ones are shown but cannot be picked, so drawings stay private. */
export function RepoOption({ repo, selected, onSelect }: RepoOptionProps) {
  return (
    <li>
      <label
        className={classNames("repo-option", selected && "selected")}
        aria-disabled={!repo.isPrivate}
      >
        <input
          type="radio"
          name="sync-repo"
          checked={selected}
          disabled={!repo.isPrivate}
          onChange={onSelect}
        />
        <span className="repo-name">{repoFullName(repo)}</span>
        {repo.isPrivate ? (
          <Lock size={13} strokeWidth={1.75} aria-label="Private" />
        ) : (
          <span className="repo-note">Public, so it cannot be used</span>
        )}
      </label>
    </li>
  );
}
