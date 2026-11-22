type Listener = () => void;

/** Tells the sync engine that something changed locally, so it can plan an upload. */
export class SyncTrigger {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  fire(): void {
    for (const listener of this.listeners) listener();
  }
}
