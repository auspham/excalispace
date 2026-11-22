/** A timeout that can be restarted or cancelled. Starting it again cancels the one still pending. */
export class RestartableTimer {
  private id: ReturnType<typeof setTimeout> | null = null;

  start(delayMs: number, callback: () => void): void {
    this.clear();
    this.id = setTimeout(() => {
      this.id = null;
      callback();
    }, delayMs);
  }

  /** Whether a run is waiting to happen. */
  isActive(): boolean {
    return this.id !== null;
  }

  clear(): void {
    if (this.id === null) return;
    clearTimeout(this.id);
    this.id = null;
  }
}
