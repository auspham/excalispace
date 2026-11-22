import { useState } from "react";
import type { AccessibleRepo } from "../../../cloud/repoList";
import { useLibrary } from "../../library/LibraryContext";
import { useConnect } from "./useConnect";
import { AddRepoLink } from "./AddRepoLink";
import { RepoList } from "./RepoList";

/** What connecting does to the library, in numbers the user can check. */
const connectNote = (drawingCount: number): string =>
  drawingCount === 0
    ? "Drawings already in the repository will be downloaded."
    : `Your ${drawingCount} drawing${drawingCount === 1 ? "" : "s"} will be uploaded, and drawings already in the repository will be downloaded.`;

/** Lists the repositories the app can see, so the user chooses where their drawings are kept. */
export function RepoChooser({
  login,
  repos,
  notice,
}: {
  login: string;
  repos: readonly AccessibleRepo[];
  notice?: string;
}) {
  const { drawings } = useLibrary();
  const [chosen, setChosen] = useState<AccessibleRepo | null>(
    () => repos.find((repo) => repo.isPrivate) ?? null,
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
          disabled={!chosen || busy}
          onClick={() => void submit()}
        >
          {busy ? "Connecting..." : "Connect"}
        </button>
      </div>
    </div>
  );
}
