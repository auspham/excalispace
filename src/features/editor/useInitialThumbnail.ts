import { useEffect } from "react";
import type { DrawingContent, DrawingMeta } from "../../domain/drawing";
import type { SaveController } from "./SaveController";

/** How long to wait after opening, so Excalidraw has rendered the drawing before it is captured. */
const RENDER_DELAY_MS = 1500;

/**
 * Imported, duplicated and restored drawings have no preview yet. Generates one shortly after the
 * drawing opens, as long as it has something to show.
 */
export function useInitialThumbnail(
  controller: SaveController,
  meta: DrawingMeta,
  content: DrawingContent,
): void {
  const hasContent = content.elements.some((element) => !element.isDeleted);
  const needsThumbnail = meta.thumbnail === null && hasContent;

  useEffect(() => {
    if (!needsThumbnail) return;
    const timer = setTimeout(() => void controller.refreshThumbnail(), RENDER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [controller, needsThumbnail]);
}
