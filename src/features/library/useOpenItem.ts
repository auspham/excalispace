import { useMemo } from "react";
import { useMatch } from "react-router";
import type { OpenItem } from "./folderDeletion";

/** The drawing or folder the address currently points at, if any. */
export function useOpenItem(): OpenItem {
  const drawingId = useMatch("/d/:drawingId")?.params.drawingId;
  const folderId = useMatch("/f/:folderId")?.params.folderId;
  return useMemo(() => ({ drawingId, folderId }), [drawingId, folderId]);
}
