import type { DrawingRecord, LibraryDocument } from "./libraryDocument";
import { gitBlobSha } from "./gitSha";
import type { ScenePayload, UploadReceipt } from "./LocalPort";
import { MARKER_CONTENT, MARKER_PATH, LIBRARY_PATH, filePath, scenePath } from "./repoPaths";
import type { CommitChange, FileWrite } from "./RemoteStore";
import { serializeLibrary } from "./remoteLibrary";

/** What to commit, the library it produces, and what to tell the local side once it is stored. */
export interface PushPlan {
  change: Omit<CommitChange, "baseCommit">;
  document: LibraryDocument;
  receipts: UploadReceipt[];
}

interface Upload {
  record: DrawingRecord;
  writes: FileWrite[];
  deletes: string[];
  receipt: UploadReceipt;
}

/**
 * One drawing's upload: its scene, and only the images the remote does not have yet. The sha is
 * computed here, so the library file can name the scene in the same commit that stores it.
 */
async function prepareUpload(
  record: DrawingRecord,
  remote: DrawingRecord | undefined,
  payload: ScenePayload,
): Promise<Upload> {
  const sha = await gitBlobSha(payload.scene);
  const fileIds: string[] = payload.files.map((file) => file.id).sort();
  const known = new Set(remote?.fileIds ?? []);
  const newFiles = payload.files.filter((file) => !known.has(file.id));
  return {
    record: { ...record, sceneSha: sha, fileIds },
    writes: [
      { path: scenePath(record.id), content: payload.scene },
      ...newFiles.map((file) => ({
        path: filePath(record.id, file.id),
        content: JSON.stringify(file),
      })),
    ],
    deletes: [...known].filter((id) => !fileIds.includes(id)).map((id) => filePath(record.id, id)),
    receipt: { id: record.id, version: payload.version, sha, fileIds },
  };
}

/** The files of drawings the remote has but the merged library no longer does. */
const removedFiles = (remote: LibraryDocument, merged: LibraryDocument): string[] => {
  const kept = new Set(merged.drawings.map((drawing) => drawing.id));
  return remote.drawings
    .filter((drawing) => !kept.has(drawing.id))
    .flatMap((drawing) => [
      scenePath(drawing.id),
      ...drawing.fileIds.map((id) => filePath(drawing.id, id)),
    ]);
};

interface PlanInput {
  merged: LibraryDocument;
  remote: LibraryDocument;
  /** False when the remote has no `library.json`, in which case the repo also gets its marker file. */
  remoteHasLibrary: boolean;
  readScene: (id: string) => Promise<ScenePayload | null>;
}

/** The uploads for every drawing whose canvas is not stored remotely yet. A drawing that vanished meanwhile is skipped. */
async function prepareUploads({ merged, remote, readScene }: PlanInput): Promise<Upload[]> {
  const remoteById = new Map(remote.drawings.map((drawing) => [drawing.id, drawing]));
  const uploads: Upload[] = [];
  for (const record of merged.drawings.filter((drawing) => drawing.sceneSha === null)) {
    const payload = await readScene(record.id);
    if (payload) uploads.push(await prepareUpload(record, remoteById.get(record.id), payload));
  }
  return uploads;
}

/**
 * Works out the one commit that makes the remote match the merged library, or null if the remote
 * already does. Everything goes in a single commit, so another device never sees half of a change.
 */
export async function planPush(input: PlanInput): Promise<PushPlan | null> {
  const uploads = await prepareUploads(input);
  const uploaded = new Map(uploads.map((upload) => [upload.record.id, upload.record]));
  const document: LibraryDocument = {
    ...input.merged,
    drawings: input.merged.drawings
      .filter((drawing) => drawing.sceneSha !== null || uploaded.has(drawing.id))
      .map((drawing) => uploaded.get(drawing.id) ?? drawing),
  };
  const writes = uploads.flatMap((upload) => upload.writes);
  const deletes = [
    ...removedFiles(input.remote, document),
    ...uploads.flatMap((upload) => upload.deletes),
  ];
  const library = serializeLibrary(document);
  if (writes.length === 0 && deletes.length === 0 && library === serializeLibrary(input.remote))
    return null;
  const marker = input.remoteHasLibrary ? [] : [{ path: MARKER_PATH, content: MARKER_CONTENT }];
  const count = uploads.length;
  return {
    change: {
      message:
        count > 0
          ? `chore(sync): update ${count} drawing${count === 1 ? "" : "s"}`
          : "chore(sync): update library",
      writes: [...writes, { path: LIBRARY_PATH, content: library }, ...marker],
      deletes,
    },
    document,
    receipts: uploads.map((upload) => upload.receipt),
  };
}
