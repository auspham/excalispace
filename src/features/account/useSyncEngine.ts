import { useEffect, useMemo, useState } from "react";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { GitHubRemoteStore } from "../../cloud/GitHubRemoteStore";
import { Signal } from "../../shared/Signal";
import { liveMergeEnv } from "../../sync/liveEnv";
import { SyncEngine } from "../../sync/SyncEngine";
import { INITIAL_SYNC_STATUS, type SyncStatus } from "../../sync/syncStatus";
import { startSyncTriggers } from "../../sync/syncTriggers";
import type { AccountState } from "./accountModel";
import type { SyncRuntime } from "./syncRuntime";

/** What an editor needs to know about the last time sync changed a drawing. `at` tells two changes apart. */
export interface RemoteChange {
  ids: readonly string[];
  at: number;
}

/** Numbers each change, so two changes to the same drawings can be told apart. */
let changeCount = 0;

/** Used while there is no engine, so the status can always be read. */
export const IDLE_SIGNAL = new Signal<SyncStatus>(INITIAL_SYNC_STATUS);

/**
 * Runs a sync engine for as long as the account is ready, and stops it when the user signs out or
 * picks another repo. Returns the engine and the last change sync made to drawings.
 * `onSessionEnded` must keep its identity across renders, or the engine is rebuilt each time.
 */
export function useSyncEngine(
  account: AccountState,
  client: GitHubClient,
  runtime: SyncRuntime,
  onSessionEnded: () => Promise<void>,
) {
  const [remoteChange, setRemoteChange] = useState<RemoteChange | null>(null);
  const repo = account.status === "ready" ? account.repo : null;
  const owner = repo?.owner;
  const name = repo?.name;

  const engine = useMemo(() => {
    if (owner === undefined || name === undefined) return null;
    return new SyncEngine({
      remote: new GitHubRemoteStore(client, { owner, name }),
      local: runtime.replica,
      env: liveMergeEnv,
      onApplied: (ids) => {
        runtime.notifyChanged();
        setRemoteChange({ ids, at: ++changeCount });
      },
      onSessionEnded,
    });
  }, [owner, name, client, runtime, onSessionEnded]);

  useEffect(
    () => (engine ? startSyncTriggers(engine, runtime.trigger) : undefined),
    [engine, runtime],
  );

  return { engine, remoteChange };
}
