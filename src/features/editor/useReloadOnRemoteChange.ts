import { useEffect, useRef } from "react";
import type { DrawingId } from "../../domain/drawing";
import { useAccount } from "../account/AccountContext";
import type { SaveController } from "./SaveController";

/**
 * Reloads the open drawing when sync replaced it with a newer version from another device, so the
 * editor does not keep showing, and then saving over, an old copy. A drawing with unsaved edits
 * is left alone.
 */
export function useReloadOnRemoteChange(
  drawingId: DrawingId,
  controller: SaveController,
  onReload: () => void,
): void {
  const { remoteChange } = useAccount();
  const handled = useRef(remoteChange?.at ?? 0);

  useEffect(() => {
    if (!remoteChange || remoteChange.at === handled.current) return;
    handled.current = remoteChange.at;
    if (remoteChange.ids.includes(drawingId) && !controller.isPending()) onReload();
  }, [remoteChange, drawingId, controller, onReload]);
}
