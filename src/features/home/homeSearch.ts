import type { DrawingMeta } from "../../domain/drawing";
import type { FolderMeta } from "../../domain/folder";
import { pathTo } from "../../domain/folderTree";

/** Greetings by the hour the day is in. The first row whose `before` is later than the hour wins. */
const GREETINGS: readonly { before: number; text: string }[] = [
  { before: 5, text: "Working late" },
  { before: 12, text: "Good morning" },
  { before: 18, text: "Good afternoon" },
];

/** Time-of-day greeting for the home page heading. */
export const greeting = (hour: number): string =>
  GREETINGS.find((row) => hour < row.before)?.text ?? "Good evening";

/** The greeting, addressed to the user when their name is known: `Good afternoon, Austin`. */
export const greetingFor = (hour: number, name: string | null): string =>
  name ? `${greeting(hour)}, ${name}` : greeting(hour);

/** Drawings most recently edited first. */
export const recentDrawings = (drawings: readonly DrawingMeta[]): DrawingMeta[] =>
  [...drawings].sort((a, b) => b.updatedAt - a.updatedAt);

/** The drawings whose name or folder path contains `needle`, ignoring case. */
export const matchingDrawings = (
  drawings: readonly DrawingMeta[],
  folders: readonly FolderMeta[],
  needle: string,
): DrawingMeta[] =>
  drawings.filter((meta) => {
    const location = pathTo(folders, meta.folderId).map((folder) => folder.name);
    return [meta.name, ...location].join(" ").toLowerCase().includes(needle);
  });

/** The folders whose name contains `needle`, ignoring case. */
export const matchingFolders = (folders: readonly FolderMeta[], needle: string): FolderMeta[] =>
  folders.filter((folder) => folder.name.toLowerCase().includes(needle));
