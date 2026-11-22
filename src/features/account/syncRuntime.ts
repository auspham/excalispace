import type { LocalReplica } from "../../sync/LocalReplica";
import type { SyncTrigger } from "../../storage/SyncTrigger";

/** The local half of syncing, built once at startup and handed to the account feature. */
export interface SyncRuntime {
  replica: LocalReplica;
  trigger: SyncTrigger;
  /** Tells the UI that sync changed the library. */
  notifyChanged: () => void;
}
