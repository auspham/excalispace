import { RefreshCw } from "lucide-react";
import { type RepoRef, repoFullName } from "../../../cloud/repoSelection";
import { SettingRow } from "../../../shell/settings/SettingRow";
import { describeSync } from "../accountModel";
import { useAccount } from "../AccountContext";
import { SignOutButton } from "./SignOutButton";

/** Shown while a repository is connected: where drawings go, how syncing is doing, and the ways out. */
export function ConnectedPanel({ login, repo }: { login: string; repo: RepoRef }) {
  const { syncStatus, syncNow, startChange } = useAccount();

  return (
    <>
      <SettingRow
        title={`Syncing to ${repoFullName(repo)}`}
        description={`Signed in as ${login}. ${describeSync(syncStatus)}`}
      >
        <button
          type="button"
          className="button"
          disabled={syncStatus.state === "syncing"}
          onClick={() => void syncNow()}
        >
          <RefreshCw size={15} strokeWidth={1.75} /> Sync now
        </button>
      </SettingRow>
      <SettingRow
        title="Account"
        description="Changing the repository uploads your whole library to the new one. Nothing is deleted from the old one, and you can cancel."
      >
        <button type="button" className="button" onClick={() => void startChange()}>
          Change repository
        </button>
        <SignOutButton />
      </SettingRow>
    </>
  );
}
