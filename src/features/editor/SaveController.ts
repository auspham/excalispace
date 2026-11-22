import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import { type DrawingContent, type DrawingId, SaveStatus } from "../../domain/drawing";
import {
  AUTOSAVE_DEBOUNCE_MS,
  STROKE_RELEASE_SAVE_MS,
  THUMBNAIL_INTERVAL_MS,
} from "../../shared/constants";
import { RestartableTimer } from "../../shared/RestartableTimer";
import type { DrawingRepository } from "../../storage/DrawingRepository";
import { sceneFingerprint, sceneSignal } from "../../storage/scene";
import { SaveStatusStore } from "./SaveStatusStore";
import { type SceneSnapshot } from "./sceneSnapshot";
import { type ThumbnailGenerator, ThumbnailMaker } from "./ThumbnailMaker";

export type { SceneSnapshot } from "./sceneSnapshot";

/**
 * `baseline` is the content the editor was opened with. It defines what 'no changes' means, so
 * the change event Excalidraw fires on mount does not cause a write. The timing options exist so
 * tests can use short values.
 */
export interface SaveControllerOptions {
  repo: DrawingRepository;
  id: DrawingId;
  baseline: DrawingContent;
  generateThumbnail?: ThumbnailGenerator;
  debounceMs?: number;
  releaseDelayMs?: number;
  thumbnailIntervalMs?: number;
  now?: () => number;
}

const fingerprintOf = (snapshot: SceneSnapshot): string =>
  sceneFingerprint(snapshot.elements, snapshot.appState, snapshot.files);

/**
 * Decides when and how a drawing is written to storage. It is plain TypeScript, with no React,
 * so it can be tested alone. It records Excalidraw's change events, saves after a quiet period or
 * right after a stroke is released, never runs two writes at once, and exposes a status for the
 * save indicator.
 */
export class SaveController {
  private readonly status = new SaveStatusStore();
  private readonly quietTimer = new RestartableTimer();
  private readonly releaseTimer = new RestartableTimer();
  private readonly thumbnails: ThumbnailMaker;
  private latest: SceneSnapshot | null = null;
  private lastSignal: string;
  /** Fingerprint of what was last written, or of what the drawing was opened with. */
  private savedFingerprint: string;
  /** Writes run one after another through this chain, so two never overlap. A queued write that finds nothing new does nothing. */
  private chain: Promise<void> = Promise.resolve();

  private readonly repo: DrawingRepository;
  private readonly id: DrawingId;
  private readonly debounceMs: number;
  private readonly releaseDelayMs: number;

  constructor(options: SaveControllerOptions) {
    this.repo = options.repo;
    this.id = options.id;
    this.debounceMs = options.debounceMs ?? AUTOSAVE_DEBOUNCE_MS;
    this.releaseDelayMs = options.releaseDelayMs ?? STROKE_RELEASE_SAVE_MS;
    this.thumbnails = new ThumbnailMaker(
      options.generateThumbnail,
      options.thumbnailIntervalMs ?? THUMBNAIL_INTERVAL_MS,
      options.now ?? Date.now,
    );
    const { elements, appState, files } = options.baseline;
    this.savedFingerprint = sceneFingerprint(elements, appState, files);
    this.lastSignal = sceneSignal(elements, appState, files);
  }

  getStatus = (): SaveStatus => this.status.get();

  subscribe = this.status.subscribe;

  /** True while edits are unsaved or a write is running. Used to warn before the tab closes. */
  isPending(): boolean {
    return this.status.isPending();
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
    this.markDirtyIfChanged(sceneSignal(elements, appState, files));
    this.quietTimer.start(this.debounceMs, () => void this.enqueueSave(false));
  };

  /**
   * Saves shortly after a stroke is released, so a finished stroke is stored almost immediately.
   * It has its own timer: change events keep arriving as the mouse moves, and they would keep
   * postponing a shared debounce.
   */
  onPointerUp = (): void => {
    if (!this.latest) return;
    this.releaseTimer.start(this.releaseDelayMs, () => void this.enqueueSave(false));
  };

  /**
   * Saves right now and waits for the write. Used by Ctrl+S, leaving the page and navigating away.
   * Always produces a fresh thumbnail.
   */
  flush = async (): Promise<void> => {
    this.quietTimer.clear();
    this.releaseTimer.clear();
    await this.enqueueSave(true);
  };

  /**
   * Generates and stores a preview for a drawing that has none yet. It saves no content and does not
   * change the edited time.
   */
  refreshThumbnail = (): Promise<void> => this.enqueue(() => this.storeThumbnailOnly());

  private enqueue(task: () => Promise<void>): Promise<void> {
    this.chain = this.chain.then(task);
    return this.chain;
  }

  private enqueueSave(forceThumbnail: boolean): Promise<void> {
    return this.enqueue(() => this.save(forceThumbnail));
  }

  /** The unsaved indicator can come on as soon as something may have changed. */
  private markDirtyIfChanged(signal: string): void {
    if (signal === this.lastSignal) return;
    this.lastSignal = signal;
    if (this.status.get() === SaveStatus.Saved) this.status.set(SaveStatus.Dirty);
  }

  /**
   * Writes the latest scene if it differs from what was last saved. It compares fingerprints, not
   * object identity, because Excalidraw reports new objects for unchanged content all the time.
   */
  private async save(forceThumbnail: boolean): Promise<void> {
    const snapshot = this.latest;
    if (!snapshot) return;
    const fingerprint = fingerprintOf(snapshot);
    if (fingerprint === this.savedFingerprint) return this.settleIfDirty();

    this.status.set(SaveStatus.Saving);
    try {
      await this.write(snapshot, fingerprint, forceThumbnail);
      this.status.set(this.hasUnsavedChanges() ? SaveStatus.Dirty : SaveStatus.Saved);
    } catch {
      this.status.set(SaveStatus.Error);
    }
  }

  private async write(snapshot: SceneSnapshot, fingerprint: string, forceThumbnail: boolean) {
    const thumbnail = await this.thumbnails.maybeMake(snapshot, forceThumbnail);
    const { elements, appState, files } = snapshot;
    await this.repo.saveContent(this.id, { elements, appState, files }, thumbnail);
    this.savedFingerprint = fingerprint;
    if (thumbnail) this.thumbnails.recordMade();
  }

  private async storeThumbnailOnly(): Promise<void> {
    const snapshot = this.latest;
    const thumbnail = snapshot && (await this.thumbnails.maybeMake(snapshot, true));
    if (!thumbnail) return;
    try {
      await this.repo.setThumbnail(this.id, thumbnail);
      this.thumbnails.recordMade();
    } catch {
      return;
    }
  }

  /** A change event that turned out not to change anything leaves nothing unsaved. */
  private settleIfDirty(): void {
    if (this.status.get() === SaveStatus.Dirty) this.status.set(SaveStatus.Saved);
  }

  /** Whether the latest scene differs from what was last saved, compared by content. */
  private hasUnsavedChanges(): boolean {
    return this.latest !== null && fingerprintOf(this.latest) !== this.savedFingerprint;
  }
}
