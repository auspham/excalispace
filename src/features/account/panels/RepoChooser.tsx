import { useState } from "react";
import type { AccessibleRepo } from "../../../cloud/repoList";
import type { RepoRef } from "../../../cloud/repoSelection";
import { useLibrary } from "../../library/LibraryContext";
import { useConnect } from "./useConnect";
import { AddRepoLink } from "./AddRepoLink";
import { RepoList } from "./RepoList";

/** Whether a repo is the one already in use. */
const isCurrent = (repo: AccessibleRepo, current: RepoRef | undefined): boolean =>
  current !== undefined && repo.owner === current.owner && repo.name === current.name;

/** What connecting does to the library, in numbers the user can check. */
const connectNote = (drawingCount: number): string =>
  drawingCount === 0
    ? "Drawings already in the repository will be downloaded."
    : `Your ${drawingCount} drawing${drawingCount === 1 ? "" : "s"} will be uploaded, and drawings already in the repository will be downloaded.`;

interface RepoChooserProps {
  login: string;
  repos: readonly AccessibleRepo[];
  notice?: string;
  /** The repo in use, when this is a change. It is marked as chosen, and choosing it again does nothing. */
  current?: RepoRef;
  /** Present when this is a change, so there is a way back. */
  onCancel?: () => void;
}

/** Lists the repositories the app can see, so the user chooses where their drawings are kept. */
export function RepoChooser({ login, repos, notice, current, onCancel }: RepoChooserProps) {
  const { drawings } = useLibrary();
  const [chosen, setChosen] = useState<AccessibleRepo | null>(
    () =>
      repos.find((repo) => isCurrent(repo, current)) ??
      repos.find((repo) => repo.isPrivate) ??
      null,
  );
  const { problem, busy, submit } = useConnect(chosen, notice);

  return (
    <div className="repo-chooser">
      <p className="setting-description">
        Signed in as {login}. Choose the private repository to keep your drawings in.{" "}
        {connectNote(drawings?.length ?? 0)}
      </p>
      <RepoList repos={repos} chosen={chosen} onChoose={setChosen} />
      <AddRepoLink />
      {problem && (
        <p className="account-error" role="alert">
          {problem}
        </p>
      )}
      <div className="account-actions">
        <button
          type="button"
          className="button primary"
          disabled={!chosen || busy || isCurrent(chosen, current)}
          onClick={() => void submit()}
        >
          {busy ? "Connecting..." : "Connect"}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
