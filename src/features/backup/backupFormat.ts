import type { BinaryFileData } from "@excalidraw/excalidraw/types";
import { z } from "zod";
import { parseJson } from "../../shared/json";

/** Marker that identifies a backup file, so import can tell a backup from an ordinary drawing. */
export const BACKUP_FORMAT = "excalispace-backup";

// Backups made before the project was renamed carry this marker and must still import.
const LEGACY_BACKUP_FORMAT = "excalidraw-manager-backup";
const formatSchema = z.enum([BACKUP_FORMAT, LEGACY_BACKUP_FORMAT]);

/** Version of the backup file format. A file with a higher version is refused rather than misread. */
export const BACKUP_VERSION = 1;

/** A folder in a backup. Ids are only meaningful inside the file, to link drawings and parents. */
const backupFolderSchema = z.object({
  id: z.string(),
  name: z.string(),
  parentId: z.string().nullable(),
});

/** A drawing in a backup: its stored scene, its images, and which backup folder it sits in. */
const backupDrawingSchema = z.object({
  name: z.string(),
  folderId: z.string().nullable(),
  favorite: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
  scene: z.string(),
  files: z.array(z.custom<BinaryFileData>()),
});

/** A whole-library backup: the folder tree and every active drawing. */
const backupSchema = z.object({
  format: formatSchema,
  version: z.number(),
  exportedAt: z.number().catch(0),
  folders: z.array(backupFolderSchema),
  drawings: z.array(backupDrawingSchema),
});

export type BackupFolder = z.infer<typeof backupFolderSchema>;
export type BackupDrawing = z.infer<typeof backupDrawingSchema>;
export type LibraryBackup = z.infer<typeof backupSchema>;

/**
 * The checks a file must pass, in order, each with the message shown when it fails. They run one at
 * a time so the user hears the most useful reason: not a backup, then too new, then incomplete.
 */
const CHECKS: readonly (readonly [z.ZodType, string])[] = [
  [z.object({ format: formatSchema }), "This file is not a library backup."],
  [
    z.object({ version: z.number().max(BACKUP_VERSION) }),
    "This backup was made by a newer version of the app.",
  ],
  [
    z.object({ folders: z.array(z.unknown()), drawings: z.array(z.unknown()) }),
    "This backup is incomplete.",
  ],
];

/**
 * Validates a backup file and returns it typed. Throws a message fit to show the user when the file
 * is not a backup, comes from a newer version, or is malformed.
 */
export const parseBackup = (text: string): LibraryBackup => {
  const parsed = parseJson(text);
  for (const [check, message] of CHECKS) {
    if (!check.safeParse(parsed).success) throw new Error(message);
  }
  const backup = backupSchema.safeParse(parsed);
  if (!backup.success) throw new Error("This backup contains invalid entries.");
  return backup.data;
};
