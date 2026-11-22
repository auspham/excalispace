import type { ManagerDatabase } from "../storage/local/db";
import { SyncStateStore } from "../storage/local/SyncStateStore";
import type { SyncHead } from "../storage/syncRecords";
import type { LocalPort, PullPayload, ScenePayload, UploadReceipt } from "./LocalPort";
import { applyRemote } from "./applyRemote";
import { buildLocalDocument } from "./localDocument";
import type { LibraryDocument } from "./libraryDocument";
import type { MergeResult } from "./mergeLibrary";
import { resetSyncState } from "./resetSync";
import { readScenePayload, recordSettled, recordUploads, storedFileIds } from "./scenePayload";

/** The local library as the sync engine sees it, backed by the browser database. */
export class LocalReplica implements LocalPort {
  private readonly state: SyncStateStore;

  constructor(private readonly db: ManagerDatabase) {
    this.state = new SyncStateStore(db);
  }

  document = (): Promise<LibraryDocument> => buildLocalDocument(this.db);
  head = (): Promise<SyncHead | null> => this.state.head();
  setHead = (head: SyncHead): Promise<void> => this.state.setHead(head);
  storedFileIds = (id: string): Promise<Set<string>> => storedFileIds(this.db, id);
  readScene = (id: string): Promise<ScenePayload | null> => readScenePayload(this.db, id);
  apply = (merge: MergeResult, pulls: readonly PullPayload[]): Promise<void> =>
    applyRemote(this.db, merge, pulls);
  /** Forgets the remote, so the library is uploaded afresh to a different repo. */
  reset = (): Promise<void> => resetSyncState(this.db);
  markSettled = (receipts: readonly UploadReceipt[]): Promise<void> =>
    recordSettled(this.db, receipts);
  finishPush = (receipts: readonly UploadReceipt[]): Promise<void> =>
    recordUploads(this.db, receipts);
}
