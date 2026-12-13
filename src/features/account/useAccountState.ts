import { useCallback, useState } from "react";
import { type TokenSource, signOut } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { type AccessibleRepo, listAccessibleRepos } from "../../cloud/repoList";
import {
  isDifferentFromSyncedRepo,
  writeRepoSelection,
  writeSyncedRepo,
} from "../../cloud/repoSelection";
import { clearSignedIn } from "../../cloud/signInHint";
import type { LocalReplica } from "../../sync/LocalReplica";
import { connectRepo } from "./connectRepo";
import { useAccountLoader } from "./useAccountLoader";
import { useAutoConnect } from "./useAutoConnect";

/**
 * The account, plus what the user can do with it: connect a repo, change it, and sign out. A
 * different repo starts from a clean slate, so the whole library is uploaded to it. Changing only
 * offers the choice: the current repo stays connected until another one is picked, so the user
 * can cancel. `choices` holds the repos on offer while a change is under way.
 */
export function useAccountState(tokens: TokenSource, client: GitHubClient, replica: LocalReplica) {
  const { state, set, refresh } = useAccountLoader(tokens, client);
  const [choices, setChoices] = useState<AccessibleRepo[] | null>(null);

  const connect = useCallback(
    async (repo: AccessibleRepo): Promise<string | null> => {
      const problem = await connectRepo(client, repo);
      if (problem) return problem;
      if (isDifferentFromSyncedRepo(repo)) await replica.reset();
      writeSyncedRepo(repo);
      setChoices(null);
      await refresh();
      return null;
    },
    [client, replica, refresh],
  );

  const startChange = useCallback(async () => {
    setChoices(await listAccessibleRepos(client).catch(() => null));
  }, [client]);

  const cancelChange = useCallback(() => setChoices(null), []);

  const leave = useCallback(async () => {
    writeRepoSelection(null);
    await signOut();
    clearSignedIn();
    tokens.invalidate();
    setChoices(null);
    set({ status: "signed-out" });
  }, [tokens, set]);

  useAutoConnect(state, connect, set);
  return { state, refresh, connect, choices, startChange, cancelChange, signOut: leave };
}
