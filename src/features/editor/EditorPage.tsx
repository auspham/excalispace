import { useState } from "react";
import { useParams } from "react-router";
import type { DrawingId } from "../../domain/drawing";
import { DrawingLoader } from "./DrawingLoader";

/**
 * The route for one drawing. The loader is keyed by drawing and by a reload counter, so switching
 * drawings or restoring a version remounts Excalidraw with the right content and its undo history
 * never leaks from one drawing into another.
 */
export function EditorPage() {
  const { drawingId } = useParams();
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <DrawingLoader
      key={`${drawingId}:${reloadKey}`}
      drawingId={drawingId as DrawingId}
      onReload={() => setReloadKey((key) => key + 1)}
    />
  );
}
