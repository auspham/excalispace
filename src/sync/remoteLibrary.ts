import { type LibraryDocument, libraryDocumentSchema } from "./libraryDocument";
import { LIBRARY_PATH } from "./repoPaths";
import type { RemoteStore } from "./RemoteStore";

/** Raised when the remote holds something that is not a valid library, which must never be overwritten blindly. */
export class RemoteFormatError extends Error {}

/** Parses the text of `library.json`, throwing `RemoteFormatError` if it is not valid. */
export const parseLibrary = (text: string): LibraryDocument => {
  try {
    return libraryDocumentSchema.parse(JSON.parse(text));
  } catch {
    throw new RemoteFormatError("library.json in the repo is not a valid library");
  }
};

/** The remote library at a commit, or null when the repo has none yet. */
export async function readRemoteLibrary(
  remote: RemoteStore,
  commit: string,
): Promise<LibraryDocument | null> {
  const text = await remote.readText(commit, LIBRARY_PATH);
  return text === null ? null : parseLibrary(text);
}

/** The library as stored: ordered by id, so the same library always gives the same text and diffs stay small. */
export const serializeLibrary = (library: LibraryDocument): string => {
  const byId = <T extends { id: string }>(list: readonly T[]): T[] =>
    [...list].sort((a, b) => a.id.localeCompare(b.id));
  return `${JSON.stringify(
    {
      ...library,
      folders: byId(library.folders),
      drawings: byId(library.drawings).map((d) => ({ ...d, fileIds: [...d.fileIds].sort() })),
      tombstones: byId(library.tombstones),
    },
    null,
    2,
  )}\n`;
};
