import { loadFromBlob } from "@excalidraw/excalidraw";
import type { FolderId } from "../../domain/folder";
import { downloadBlob } from "../../shared/download";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { buildBackup, restoreBackup } from "../backup/backup";
import { type LibraryBackup, parseBackup } from "../backup/backupFormat";

type Navigate = (to: string) => void;

/** Where an imported drawing goes, and whether it is opened afterwards. */
export interface ImportTarget {
  folderId: FolderId | null;
  open: boolean;
}

/** The drawing's name taken from its file name, without the extension or a doubled `.excalidraw`. */
const nameFromFile = (fileName: string): string =>
  fileName.replace(/(\.excalidraw)?\.(excalidraw|json|png|svg)$/i, "") || "Imported drawing";

/** The backup in a file, or null if the file is not one. A backup is also a .json file. */
async function readBackupFile(file: File): Promise<LibraryBackup | null> {
  if (!/\.(json|excalidraw)$/i.test(file.name)) return null;
  return file
    .text()
    .then(parseBackup)
    .catch(() => null);
}

async function importBackup(
  repository: LibraryRepository,
  navigate: Navigate,
  backup: LibraryBackup,
): Promise<void> {
  const message = `This is a library backup with ${backup.drawings.length} drawings and ${backup.folders.length} folders. Add them to your library?`;
  if (!window.confirm(message)) return;
  await restoreBackup(repository, backup);
  navigate("/");
}

/**
 * Imports a file chosen by the user: a library backup, or a drawing as `.excalidraw`, or a PNG or
 * SVG with the drawing embedded. Backups are tried first, since they look like ordinary JSON.
 */
export async function importFile(
  repository: LibraryRepository,
  navigate: Navigate,
  file: File,
  target: ImportTarget = { folderId: null, open: true },
): Promise<void> {
  try {
    const backup = await readBackupFile(file);
    if (backup) return await importBackup(repository, navigate, backup);
    const { elements, appState, files } = await loadFromBlob(file, null, null);
    const meta = await repository.create(
      nameFromFile(file.name),
      { elements, appState, files },
      target.folderId,
    );
    if (target.open) navigate(`/d/${meta.id}`);
  } catch {
    window.alert("That file is not a valid Excalidraw drawing or library backup.");
  }
}

/** Downloads the whole library as one backup file, named with today's date. */
export async function downloadBackup(repository: LibraryRepository): Promise<void> {
  const backup = await buildBackup(repository);
  const day = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
  downloadBlob(blob, `excalidraw-library-${day}.json`);
}

/**
 * Imports several files one after another. A single drawing opens when it is done, as with one
 * file. With more, the user stays where they are, since there is no one drawing to show.
 */
export async function importFiles(
  repository: LibraryRepository,
  navigate: Navigate,
  files: readonly File[],
  folderId: FolderId | null,
): Promise<void> {
  for (const file of files) {
    await importFile(repository, navigate, file, { folderId, open: files.length === 1 });
  }
}
