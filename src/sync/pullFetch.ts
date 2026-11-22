import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { z } from "zod";
import { mapLimit } from "../shared/mapLimit";
import { parseJson } from "../shared/json";
import type { LocalPort, PullPayload } from "./LocalPort";
import type { MergeResult } from "./mergeLibrary";
import type { RemoteStore } from "./RemoteStore";
import { RemoteFormatError } from "./remoteLibrary";
import { filePath, scenePath } from "./repoPaths";

/** How many drawings are fetched at once. Each one makes a few requests. */
const FETCH_CONCURRENCY = 4;

/** Only the fields Excalidraw needs to show an image. Anything else in the file is kept as it is. */
const fileSchema = z.looseObject({
  id: z.string(),
  mimeType: z.string(),
  dataURL: z.string(),
  created: z.number(),
});

/** One image of a drawing, or null if it is missing or damaged. A missing image must not stop the sync. */
async function fetchFile(
  remote: RemoteStore,
  commit: string,
  drawingId: string,
  fileId: string,
): Promise<BinaryFileData | null> {
  const text = await remote.readText(commit, filePath(drawingId, fileId));
  const parsed = text === null ? undefined : fileSchema.safeParse(parseJson(text)).data;
  return (parsed as BinaryFileData | undefined) ?? null;
}

/**
 * Fetches the canvas of every drawing the merge says to pull, and the images this device lacks.
 * Everything is fetched before anything is written, so a network failure leaves the library as
 * it was.
 */
export async function fetchPulls(
  remote: RemoteStore,
  commit: string,
  merge: MergeResult,
  local: LocalPort,
): Promise<PullPayload[]> {
  const records = new Map(merge.document.drawings.map((record) => [record.id, record]));
  return mapLimit(merge.pullScenes, FETCH_CONCURRENCY, async (id) => {
    const record = records.get(id);
    const scene = await remote.readText(commit, scenePath(id));
    if (!record || scene === null)
      throw new RemoteFormatError(`The scene for drawing ${id} is missing`);
    const stored = await local.storedFileIds(id);
    const wanted = record.fileIds.filter((fileId) => !stored.has(fileId));
    const files = await Promise.all(wanted.map((fileId) => fetchFile(remote, commit, id, fileId)));
    return { record, scene, files: files.filter((file) => file !== null) };
  });
}
