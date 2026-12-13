/** The file that lists every folder and drawing. */
export const LIBRARY_PATH = "library.json";

/** Marks a repo as ours, so sync never writes into an ordinary code repo. */
export const MARKER_PATH = "excalispace.json";
export const MARKER_CONTENT = `${JSON.stringify({ format: "excalispace", version: 1 }, null, 2)}\n`;

/** Where a drawing's canvas is stored. */
export const scenePath = (id: string): string => `drawings/${id}/scene.excalidraw`;

/** Where one of a drawing's images is stored. */
export const filePath = (id: string, fileId: string): string =>
  `drawings/${id}/files/${fileId}.json`;
