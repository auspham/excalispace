import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { type DrawingContent, type DrawingId, SaveStatus } from "../../domain/drawing";
import {
  AUTOSAVE_DEBOUNCE_MS,
  STROKE_RELEASE_SAVE_MS,
  THUMBNAIL_INTERVAL_MS,
} from "../../shared/constants";
import type { DrawingRepository } from "../../storage/DrawingRepository";
import { sceneFingerprint, sceneSignal } from "../../storage/scene";

/**
 * The latest scene Excalidraw reported: its elements, full app state and in-memory image files.
 */
export interface SceneSnapshot {
  elements: readonly ExcalidrawElement[];
  appState: AppState;
  files: BinaryFiles;
}

/**
 * `baseline` is the content the editor was opened with. It defines what 'no changes' means, so
 * the change event Excalidraw fires on mount does not cause a write. The timing options exist so
 * tests can use short values.
 */
export interface SaveControllerOptions {
  repo: DrawingRepository;
  id: DrawingId;
  baseline: DrawingContent;
  generateThumbnail?: (snapshot: SceneSnapshot) => Promise<Blob | undefined>;
  debounceMs?: number;
  releaseDelayMs?: number;
  thumbnailIntervalMs?: number;
  now?: () => number;
}

type Listener = () => void;

/**
 * Decides when and how a drawing is written to storage. It is plain TypeScript, with no React,
 * so it can be tested alone. It records Excalidraw's change events, saves after a quiet period or
 * right after a stroke is released, never runs two writes at once, and exposes a status for the
 * save indicator.
 */
export class SaveController {
  private status: SaveStatus = SaveStatus.Saved;
  private readonly listeners = new Set<Listener>();
  private latest: SceneSnapshot | null = null;
  private lastSignal: string;
  /** Fingerprint of what was last written, or of what the drawing was opened with. */
  private savedFingerprint: string;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private releaseTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * Writes run one after another through this chain, so two never overlap. A queued write that
   * finds
   * nothing new simply does nothing.
   */
  private chain: Promise<void> = Promise.resolve();
  private lastThumbnailAt = 0;

  private readonly repo: DrawingRepository;
  private readonly id: DrawingId;
  private readonly generateThumbnail?: SaveControllerOptions["generateThumbnail"];
  private readonly debounceMs: number;
  private readonly releaseDelayMs: number;
  private readonly thumbnailIntervalMs: number;
  private readonly now: () => number;

  constructor(options: SaveControllerOptions) {
    this.repo = options.repo;
    this.id = options.id;
    this.generateThumbnail = options.generateThumbnail;
    this.debounceMs = options.debounceMs ?? AUTOSAVE_DEBOUNCE_MS;
    this.releaseDelayMs = options.releaseDelayMs ?? STROKE_RELEASE_SAVE_MS;
    this.thumbnailIntervalMs = options.thumbnailIntervalMs ?? THUMBNAIL_INTERVAL_MS;
    this.now = options.now ?? Date.now;

    const { elements, appState, files } = options.baseline;
    this.savedFingerprint = sceneFingerprint(elements, appState, files);
    this.lastSignal = sceneSignal(elements, appState, files);
  }

  getStatus = (): SaveStatus => this.status;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** True while edits are unsaved or a write is running. Used to warn before the tab closes. */
  isPending(): boolean {
    return this.status === SaveStatus.Dirty || this.status === SaveStatus.Saving;
  }

  /**
   * Called on every Excalidraw change, including pointer movement, so it only records the scene and
   * restarts the quiet-period timer. The expensive work happens later in `save`.
   */
  onChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ): void => {
    this.latest = { elements, appState, files };

    const signal = sceneSignal(elements, appState, files);
    if (signal !== this.lastSignal) {
      this.lastSignal = signal;
      if (this.status === SaveStatus.Saved) this.setStatus(SaveStatus.Dirty);
    }

    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.enqueueSave(false);
    }, this.debounceMs);
  };

  /**
   * Saves shortly after a stroke is released, so a finished stroke is stored almost immediately.
   * It has its own timer: change events keep arriving as the mouse moves, and they would keep
   * postponing a shared debounce.
   */
  onPointerUp = (): void => {
    if (!this.latest) return;
    this.clearReleaseTimer();
    this.releaseTimer = setTimeout(() => {
      this.releaseTimer = null;
      void this.enqueueSave(false);
    }, this.releaseDelayMs);
  };

  /**
   * Saves right now and waits for the write. Used by Ctrl+S, leaving the page and navigating away.
   * Always produces a fresh thumbnail.
   */
  flush = async (): Promise<void> => {
    this.clearTimer();
    this.clearReleaseTimer();
    await this.enqueueSave(true);
  };

  /**
   * Generates and stores a preview for a drawing that has none yet. It saves no content and does
   * not
   * change the edited time.
   */
  refreshThumbnail = (): Promise<void> => {
    this.chain = this.chain.then(async () => {
      const snapshot = this.latest;
      if (!snapshot) return;
      const thumbnail = await this.maybeThumbnail(snapshot, true);
      if (!thumbnail) return;
      try {
        await this.repo.setThumbnail(this.id, thumbnail);
        this.lastThumbnailAt = this.now();
      } catch {
        return;
      }
    });
    return this.chain;
  };

  /** Adds a save to the chain so writes run one at a time. */
  private enqueueSave(forceThumbnail: boolean): Promise<void> {
    this.chain = this.chain.then(() => this.save(forceThumbnail));
    return this.chain;
  }

  /**
   * Writes the latest scene if it differs from what was last saved. It compares fingerprints, not
   * object identity, because Excalidraw reports new objects for unchanged content all the time.
   */
  private async save(forceThumbnail: boolean): Promise<void> {
    const snapshot = this.latest;
    if (!snapshot) return;

    const fingerprint = sceneFingerprint(snapshot.elements, snapshot.appState, snapshot.files);
    if (fingerprint === this.savedFingerprint) {
      if (this.status === SaveStatus.Dirty) this.setStatus(SaveStatus.Saved);
      return;
    }

    this.setStatus(SaveStatus.Saving);
    try {
      const thumbnail = await this.maybeThumbnail(snapshot, forceThumbnail);
      await this.repo.saveContent(
        this.id,
        { elements: snapshot.elements, appState: snapshot.appState, files: snapshot.files },
        thumbnail,
      );
      this.savedFingerprint = fingerprint;
      if (thumbnail) this.lastThumbnailAt = this.now();
      this.setStatus(this.hasUnsavedChanges() ? SaveStatus.Dirty : SaveStatus.Saved);
    } catch {
      this.setStatus(SaveStatus.Error);
    }
  }

  /**
   * Generates a preview when forced or when enough time has passed. Exporting is expensive, so
   * autosaves throttle it. A failure is swallowed: a missing preview must never block a save.
   */
  private async maybeThumbnail(snapshot: SceneSnapshot, force: boolean): Promise<Blob | undefined> {
    if (!this.generateThumbnail) return undefined;
    if (!force && this.now() - this.lastThumbnailAt < this.thumbnailIntervalMs) return undefined;
    try {
      return await this.generateThumbnail(snapshot);
    } catch {
      return undefined;
    }
  }

  /** Whether the latest scene differs from what was last saved, compared by content. */
  private hasUnsavedChanges(): boolean {
    const latest = this.latest;
    if (!latest) return false;
    return (
      sceneFingerprint(latest.elements, latest.appState, latest.files) !== this.savedFingerprint
    );
  }

  private clearReleaseTimer(): void {
    if (this.releaseTimer !== null) {
      clearTimeout(this.releaseTimer);
      this.releaseTimer = null;
    }
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private setStatus(status: SaveStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.listeners) listener();
  }
}
