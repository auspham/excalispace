/** Whether a drag carries files from the computer, as opposed to something dragged inside the page. */
export const isFileDrag = (types: Iterable<string> | undefined): boolean =>
  types !== undefined && [...types].includes("Files");

/** The files of a drop, in the order they were dropped. */
export const droppedFiles = (data: DataTransfer | null): File[] => [...(data?.files ?? [])];
