import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import type { SyncHead } from "../storage/syncRecords";
import type { DrawingRecord, LibraryDocument } from "./libraryDocument";
import type { MergeResult } from "./mergeLibrary";

/** A remote drawing's canvas and images, fetched and ready to be written locally. */
export interface PullPayload {
  record: DrawingRecord;
  scene: string;
  files: BinaryFileData[];
}

/** A local drawing's canvas and images, read for upload. `version` tells if it changed meanwhile. */
export interface ScenePayload {
  scene: string;
  files: BinaryFileData[];
  version: number;
}

/** What an upload tells the local side: this scene is now stored remotely under this sha. */
export interface UploadReceipt {
  id: string;
  version: number;
  sha: string;
  fileIds: string[];
}

/** What the sync engine needs from the local library. The engine never touches storage directly. */
export interface LocalPort {
  document(): Promise<LibraryDocument>;
  head(): Promise<SyncHead | null>;
  setHead(head: SyncHead): Promise<void>;
  storedFileIds(id: string): Promise<Set<string>>;
  apply(merge: MergeResult, pulls: readonly PullPayload[]): Promise<void>;
  readScene(id: string): Promise<ScenePayload | null>;
  finishPush(receipts: readonly UploadReceipt[]): Promise<void>;
  /** Notes that canvases the remote already has, byte for byte, need no upload. */
  markSettled(receipts: readonly UploadReceipt[]): Promise<void>;
}
