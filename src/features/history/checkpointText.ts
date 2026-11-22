import type { CheckpointMeta } from "../../domain/checkpoint";

/** The name shown for a version: the user's label, or what kind of version it is. */
export const checkpointTitle = (checkpoint: CheckpointMeta): string =>
  checkpoint.label ?? (checkpoint.kind === "manual" ? "Checkpoint" : "Autosave");

/** A full date and time in the browser's language, such as `Nov 22, 2026, 9:14 AM`. */
export const formatAbsolute = (
  timestamp: number,
  dateStyle: "medium" | "long" = "medium",
): string => new Date(timestamp).toLocaleString(undefined, { dateStyle, timeStyle: "short" });

/** `1 element` or `12 elements`. */
export const elementCountText = (count: number): string =>
  `${count} ${count === 1 ? "element" : "elements"}`;
