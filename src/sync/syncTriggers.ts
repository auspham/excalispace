import type { SyncTrigger } from "../storage/SyncTrigger";
import type { SyncEngine } from "./SyncEngine";

/** Coming back to the tab syncs again, but not more often than this. */
const FOCUS_SYNC_INTERVAL_MS = 60_000;

/**
 * Starts the events that make the engine sync: local changes (after a quiet period), the tab coming
 * back into view, the network returning, and the tab being hidden with changes not yet uploaded.
 * Syncs once at the start. Returns a function that stops them.
 */
export function startSyncTriggers(engine: SyncEngine, trigger: SyncTrigger): () => void {
  let lastSyncAt = Date.now();
  const sync = () => {
    lastSyncAt = Date.now();
    void engine.syncNow();
  };
  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      if (engine.status.get().pending) sync();
    } else if (Date.now() - lastSyncAt > FOCUS_SYNC_INTERVAL_MS) sync();
  };
  const unsubscribe = trigger.subscribe(() => engine.schedule());
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", sync);
  sync();
  return () => {
    unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", sync);
    engine.dispose();
  };
}
