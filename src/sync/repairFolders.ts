import type { FolderRecord } from "./libraryDocument";

/** The folder in a loop that was changed most recently. Moving it out is the fairest way to break the loop. */
const newestOf = (loop: readonly FolderRecord[]): FolderRecord =>
  loop.reduce((newest, folder) => (folder.changedAt > newest.changedAt ? folder : newest));

/** The folders on the way up from `start` that form a loop, or null if the chain reaches the top. */
const loopFrom = (start: FolderRecord, byId: ReadonlyMap<string, FolderRecord>) => {
  const path: FolderRecord[] = [];
  let current: FolderRecord | undefined = start;
  while (current) {
    const seenAt = path.indexOf(current);
    if (seenAt >= 0) return path.slice(seenAt);
    path.push(current);
    current = current.parentId === null ? undefined : byId.get(current.parentId);
  }
  return null;
};

/**
 * Makes a merged folder list a valid tree. A folder whose parent no longer exists goes to the top
 * level. Two devices can each move a folder into the other, which makes a loop, so the most
 * recently moved folder in the loop goes to the top level too.
 */
export function repairFolders(folders: readonly FolderRecord[]): FolderRecord[] {
  const ids = new Set(folders.map((folder) => folder.id));
  let repaired = folders.map((folder) =>
    folder.parentId !== null && !ids.has(folder.parentId) ? { ...folder, parentId: null } : folder,
  );
  for (let pass = 0; pass < repaired.length; pass++) {
    const byId = new Map(repaired.map((folder) => [folder.id, folder]));
    const loop = repaired.map((folder) => loopFrom(folder, byId)).find((found) => found !== null);
    if (!loop) break;
    const mover = newestOf(loop).id;
    repaired = repaired.map((folder) =>
      folder.id === mover ? { ...folder, parentId: null } : folder,
    );
  }
  return repaired;
}
