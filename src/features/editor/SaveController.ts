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

export interface SceneSnapshot {
  elements: readonly ExcalidrawElement[];
  appState: AppState;
  files: BinaryFiles;
}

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

export class SaveController {
  private status: SaveStatus = SaveStatus.Saved;
  private readonly listeners = new Set<Listener>();
  private latest: SceneSnapshot | null = null;
  private lastSignal: string;
  private savedFingerprint: string;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private releaseTimer: ReturnType<typeof setTimeout> | null = null;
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

  isPending(): boolean {
    return this.status === SaveStatus.Dirty || this.status === SaveStatus.Saving;
  }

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

  onPointerUp = (): void => {
    if (!this.latest) return;
    this.clearReleaseTimer();
    this.releaseTimer = setTimeout(() => {
      this.releaseTimer = null;
      void this.enqueueSave(false);
    }, this.releaseDelayMs);
  };

  flush = async (): Promise<void> => {
    this.clearTimer();
    this.clearReleaseTimer();
    await this.enqueueSave(true);
  };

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

  private enqueueSave(forceThumbnail: boolean): Promise<void> {
    this.chain = this.chain.then(() => this.save(forceThumbnail));
    return this.chain;
  }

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

  private async maybeThumbnail(snapshot: SceneSnapshot, force: boolean): Promise<Blob | undefined> {
    if (!this.generateThumbnail) return undefined;
    if (!force && this.now() - this.lastThumbnailAt < this.thumbnailIntervalMs) return undefined;
    try {
      return await this.generateThumbnail(snapshot);
    } catch {
      return undefined;
    }
  }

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
