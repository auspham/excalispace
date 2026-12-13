import { NetworkError } from "./RemoteStore";

/** Where syncing stands, as the UI shows it. */
export interface SyncStatus {
  state: "idle" | "syncing" | "offline" | "error";
  /** Local changes the remote does not have yet. */
  pending: boolean;
  lastSyncedAt: number | null;
  error: string | null;
}

export const INITIAL_SYNC_STATUS: SyncStatus = {
  state: "idle",
  pending: false,
  lastSyncedAt: null,
  error: null,
};

/** A request that never reached the remote means we are offline, not that something is broken. */
export const isOfflineError = (error: unknown): boolean => error instanceof NetworkError;

/** A message fit to show the user. */
export const describeSyncError = (error: unknown): string =>
  error instanceof Error ? error.message : "Sync failed";
