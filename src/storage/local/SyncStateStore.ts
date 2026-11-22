import { type SyncHead, type SyncRecord, freshSyncRecord } from "../syncRecords";
import type { ManagerDatabase } from "./db";

const HEAD_KEY = "head";

/** What happened to an item, as far as syncing is concerned. */
export interface SyncChange {
  key: string;
  /** The canvas was edited, not just the name, folder or flags. */
  scene?: boolean;
  /** The item was deleted for good. */
  removed?: boolean;
}

const applyChange = (existing: SyncRecord, change: SyncChange, now: number): SyncRecord => ({
  ...existing,
  changedAt: now,
  sceneDirty: existing.sceneDirty || change.scene === true,
  sceneVersion: existing.sceneVersion + (change.scene ? 1 : 0),
  removedAt: change.removed ? now : null,
});

/** Reads and writes sync bookkeeping. Nothing here touches the drawings themselves. */
export class SyncStateStore {
  constructor(private readonly db: ManagerDatabase) {}

  all(): Promise<SyncRecord[]> {
    return this.db.getAll("syncState");
  }

  get(key: string): Promise<SyncRecord | undefined> {
    return this.db.get("syncState", key);
  }

  /** Records changes in one transaction. A fresh record is made for an item not seen before. */
  async record(changes: readonly SyncChange[]): Promise<void> {
    if (changes.length === 0) return;
    const tx = this.db.transaction("syncState", "readwrite");
    const now = Date.now();
    for (const change of changes) {
      const existing = (await tx.store.get(change.key)) ?? freshSyncRecord(change.key, now);
      await tx.store.put(applyChange(existing, change, now));
    }
    await tx.done;
  }

  async head(): Promise<SyncHead | null> {
    return (await this.db.get("syncHead", HEAD_KEY)) ?? null;
  }

  async setHead(head: SyncHead): Promise<void> {
    await this.db.put("syncHead", head, HEAD_KEY);
  }
}
