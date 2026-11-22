import { SaveStatus } from "../../domain/drawing";

type Listener = () => void;

/**
 * The current save status, with subscribers that are told when it changes. It has the shape React's
 * `useSyncExternalStore` expects: `get` for the value and `subscribe` for changes.
 */
export class SaveStatusStore {
  private status: SaveStatus = SaveStatus.Saved;
  private readonly listeners = new Set<Listener>();

  get = (): SaveStatus => this.status;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Changes the status and tells subscribers, unless it is already that status. */
  set(status: SaveStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.listeners) listener();
  }

  /** True while there are unsaved edits or a write is running. */
  isPending(): boolean {
    return this.status === SaveStatus.Dirty || this.status === SaveStatus.Saving;
  }
}
