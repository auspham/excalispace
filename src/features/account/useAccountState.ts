import { useCallback, useState } from "react";
import { type TokenSource, signOut } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import type { AccessibleRepo } from "../../cloud/repoList";
import { clearSignedIn } from "../../cloud/signInHint";
import {
  isDifferentFromSyncedRepo,
  writeRepoSelection,
  writeSyncedRepo,
} from "../../cloud/repoSelection";
import type { LocalReplica } from "../../sync/LocalReplica";
import { connectRepo } from "./connectRepo";
import { useAccountLoader } from "./useAccountLoader";
import { useAutoConnect } from "./useAutoConnect";

/**
 * The account, plus what the user can do with it: connect a repo, disconnect, and sign out. A
 * different repo starts from a clean slate, so the whole library is uploaded to it. Leaving a repo
 * keeps what is known about it, so connecting to it again carries on instead of starting over.
 */
export function useAccountState(tokens: TokenSource, client: GitHubClient, replica: LocalReplica) {
  const { state, set, refresh } = useAccountLoader(tokens, client);
  const [declined, setDeclined] = useState(false);

  const connect = useCallback(
    async (repo: AccessibleRepo): Promise<string | null> => {
      const problem = await connectRepo(client, repo);
      if (problem) return problem;
      if (isDifferentFromSyncedRepo(repo)) await replica.reset();
      writeSyncedRepo(repo);
      await refresh();
      return null;
    },
    [client, replica, refresh],
  );

  const disconnect = useCallback(async () => {
    setDeclined(true);
    writeRepoSelection(null);
    await refresh();
  }, [refresh]);

  const leave = useCallback(async () => {
    await disconnect();
    await signOut();
    clearSignedIn();
    tokens.invalidate();
    setDeclined(false);
    set({ status: "signed-out" });
  }, [disconnect, tokens, set]);

  useAutoConnect(state, declined, connect, set);

  return { state, refresh, connect, disconnect, signOut: leave };
}
