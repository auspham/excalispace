import { vi } from "vitest";
import { LocalDrawingRepository } from "../../src/storage/local/LocalDrawingRepository";
import { SyncStateStore } from "../../src/storage/local/SyncStateStore";
import { openLibraryDb } from "../../src/storage/local/db";
import { SyncTrackingRepository } from "../../src/storage/SyncTrackingRepository";
import { SyncTrigger } from "../../src/storage/SyncTrigger";
import { LocalReplica } from "../../src/sync/LocalReplica";
import { SyncEngine } from "../../src/sync/SyncEngine";
import type { RemoteStore } from "../../src/sync/RemoteStore";

let devices = 0;
let ids = 0;

/** One browser: its own database, the tracking repository the UI uses, and a sync engine. */
export async function makeDevice(remote: RemoteStore, pushDelayMs?: number) {
  const db = await openLibraryDb(`device-${devices++}`);
  const state = new SyncStateStore(db);
  const trigger = new SyncTrigger();
  const repo = new SyncTrackingRepository(new LocalDrawingRepository(db), state, trigger);
  const applied: string[][] = [];
  const sessionEnds: true[] = [];
  const engine = new SyncEngine({
    remote,
    local: new LocalReplica(db),
    env: () => ({ now: Date.now(), newId: () => `copy-${++ids}` }),
    pushDelayMs,
    onApplied: (changed) => applied.push([...changed]),
    onSessionEnded: async () => void sessionEnds.push(true),
  });
  return { db, repo, state, engine, trigger, applied, sessionEnds };
}

/** Moves the clock on, so changes made one after another have distinct times. */
export const tick = (ms = 1000) => vi.setSystemTime(Date.now() + ms);
