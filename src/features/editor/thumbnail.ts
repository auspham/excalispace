import { exportToBlob, getNonDeletedElements } from "@excalidraw/excalidraw";
import { THUMBNAIL_PX } from "../../shared/constants";
import type { SceneSnapshot } from "./SaveController";

export async function generateThumbnail(snapshot: SceneSnapshot): Promise<Blob | undefined> {
  const visible = getNonDeletedElements(snapshot.elements);
  if (visible.length === 0) return undefined;
  return exportToBlob({
    elements: visible,
    appState: { ...snapshot.appState, exportBackground: true },
    files: snapshot.files,
    maxWidthOrHeight: THUMBNAIL_PX,
    mimeType: "image/webp",
  });
}
