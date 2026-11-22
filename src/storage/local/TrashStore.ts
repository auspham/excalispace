import { type DrawingId, type DrawingMeta, isTrashed } from "../../domain/drawing";
import type { ManagerDatabase } from "./db";
import { HISTORY_STORES } from "./history";
import { updateDrawingMeta } from "./metaUpdate";
import { failTransaction } from "./txErrors";

/** The lifecycle of a drawing after it is created: into the trash, back out, or gone for good. */
export class TrashStore {
  constructor(private readonly db: ManagerDatabase) {}

  async listTrashed(): Promise<DrawingMeta[]> {
    const all = await this.db.getAll("meta");
    return all.filter(isTrashed).sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  }

  trash(id: DrawingId): Promise<DrawingMeta> {
    return updateDrawingMeta(this.db, id, (existing) => ({ ...existing, deletedAt: Date.now() }));
  }

  async restore(id: DrawingId): Promise<DrawingMeta> {
    const tx = this.db.transaction(["meta", "folders"], "readwrite");
    const existing = await tx.objectStore("meta").get(id);
    if (!existing) return failTransaction(tx, `Drawing ${id} does not exist`);
    // The folder may have been deleted while the drawing was in the trash.
    const folderStillExists =
      existing.folderId !== null && !!(await tx.objectStore("folders").get(existing.folderId));
    const updated: DrawingMeta = {
      ...existing,
      deletedAt: null,
      folderId: folderStillExists ? existing.folderId : null,
    };
    await Promise.all([tx.objectStore("meta").put(updated), tx.done]);
    return updated;
  }

  async delete(id: DrawingId): Promise<void> {
    await this.deletePermanently([id]);
  }

  /** Permanently removes several drawings at once, whatever state they are in. */
  deleteMany(ids: readonly DrawingId[]): Promise<void> {
    return this.deletePermanently(ids);
  }

  async purgeTrashedBefore(timestamp: number): Promise<number> {
    const expired = (await this.listTrashed()).filter((meta) => (meta.deletedAt ?? 0) < timestamp);
    await this.deletePermanently(expired.map((meta) => meta.id));
    return expired.length;
  }

  /** Removes drawings with everything attached: scene, images, versions and their images. */
  private async deletePermanently(ids: readonly DrawingId[]): Promise<void> {
    if (ids.length === 0) return;
    const tx = this.db.transaction(HISTORY_STORES, "readwrite");
    const operations: Promise<unknown>[] = [tx.done];
    for (const id of ids) {
      operations.push(tx.objectStore("meta").delete(id), tx.objectStore("scenes").delete(id));
      for (const name of ["files", "checkpoints", "historyFiles"] as const) {
        const store = tx.objectStore(name);
        for (const key of await store.index("by-drawing").getAllKeys(id)) {
          operations.push(store.delete(key as never));
        }
      }
    }
    await Promise.all(operations);
  }
}
