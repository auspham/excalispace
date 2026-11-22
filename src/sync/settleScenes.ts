import { gitBlobSha } from "./gitSha";
import type { DrawingRecord, LibraryDocument } from "./libraryDocument";
import type { LocalPort, UploadReceipt } from "./LocalPort";

/** A receipt if this drawing's canvas is byte for byte what the remote holds, otherwise null. */
async function identicalReceipt(
  record: DrawingRecord,
  theirs: DrawingRecord | undefined,
  port: Pick<LocalPort, "readScene">,
): Promise<UploadReceipt | null> {
  if (record.sceneSha !== null || !theirs?.sceneSha) return null;
  const payload = await port.readScene(record.id);
  if (!payload) return null;
  const sha = await gitBlobSha(payload.scene);
  if (sha !== theirs.sceneSha) return null;
  return { id: record.id, version: payload.version, sha, fileIds: theirs.fileIds };
}

/**
 * A drawing not uploaded yet whose canvas is exactly what the remote already holds is not an edit
 * and not a conflict. This happens when a library is connected again to a repo it was synced to
 * before, or the same drawing reaches a device two ways. Without this check each such drawing
 * would get a conflict copy. Returns the local library with those drawings marked as stored, and
 * receipts so the local side can note the same.
 */
export async function settleIdenticalScenes(
  local: LibraryDocument,
  remote: LibraryDocument,
  port: Pick<LocalPort, "readScene">,
): Promise<{ document: LibraryDocument; receipts: UploadReceipt[] }> {
  const remoteById = new Map(remote.drawings.map((drawing) => [drawing.id, drawing]));
  const receipts: UploadReceipt[] = [];
  const drawings: DrawingRecord[] = [];
  for (const record of local.drawings) {
    const receipt = await identicalReceipt(record, remoteById.get(record.id), port);
    if (receipt) receipts.push(receipt);
    drawings.push(
      receipt ? { ...record, sceneSha: receipt.sha, fileIds: receipt.fileIds } : record,
    );
  }
  return { document: { ...local, drawings }, receipts };
}
