import { RestartableTimer } from "../shared/RestartableTimer";
import { Signal } from "../shared/Signal";
import { type SyncDeps, syncOnce } from "./syncOnce";
import { HeadMovedError, SessionEndedError } from "./RemoteStore";
import {
  INITIAL_SYNC_STATUS,
  type SyncStatus,
  describeSyncError,
  isOfflineError,
} from "./syncStatus";

/** The longest a local change waits before it is uploaded. Changes made in the meantime go in the same commit. */
export const PUSH_DELAY_MS = 10_000;

/** Another device can commit between our read and our write. Each retry merges again. */
const MAX_ATTEMPTS = 3;

export interface SyncEngineOptions extends SyncDeps {
  /** Called with the ids of drawings the remote changed locally. */
  onApplied: (ids: readonly string[]) => void;
  /** Called when the session has ended, so the account can ask the user to sign in again. */
  onSessionEnded?: () => Promise<void>;
  pushDelayMs?: number;
}

/**
 * Keeps the local library and the remote repo in step. Local edits always land locally first, and
 * are uploaded later: after a quiet period, on request, or when the page comes back into view.
 * Rounds never overlap, so two devices' changes cannot interleave in one tab.
 */
export class SyncEngine {
  readonly status = new Signal<SyncStatus>(INITIAL_SYNC_STATUS);
  private readonly timer = new RestartableTimer();
  private chain: Promise<void> = Promise.resolve();
  private changes = 0;

  constructor(private readonly options: SyncEngineOptions) {}

  /**
   * Notes a local change and uploads it within the delay. The delay counts from the first change
   * that is waiting, and later changes do not push it back, so a long editing session uploads
   * steadily instead of only once the user stops.
   */
  schedule(): void {
    this.changes += 1;
    this.patch({ pending: true });
    if (this.timer.isActive()) return;
    this.timer.start(this.options.pushDelayMs ?? PUSH_DELAY_MS, () => void this.syncNow());
  }

  /** Syncs now, after any round already running. Never rejects: problems show in `status`. */
  syncNow(): Promise<void> {
    this.timer.clear();
    this.chain = this.chain.then(() => this.round());
    return this.chain;
  }

  dispose(): void {
    this.timer.clear();
  }

  private async round(): Promise<void> {
    const seen = this.changes;
    this.patch({ state: "syncing", error: null });
    try {
      const applied = await this.attempt();
      if (applied.length > 0) this.options.onApplied(applied);
      this.patch({ state: "idle", pending: this.changes !== seen, lastSyncedAt: Date.now() });
    } catch (error) {
      if (error instanceof SessionEndedError) void this.options.onSessionEnded?.();
      const offline = isOfflineError(error);
      this.patch({
        state: offline ? "offline" : "error",
        error: offline ? null : describeSyncError(error),
      });
    }
  }

  private async attempt(): Promise<string[]> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await syncOnce(this.options);
      } catch (error) {
        if (!(error instanceof HeadMovedError) || attempt >= MAX_ATTEMPTS) throw error;
      }
    }
  }

  private patch(change: Partial<SyncStatus>): void {
    this.status.set({ ...this.status.get(), ...change });
  }
}
