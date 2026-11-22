import type { DrawingId } from "../../domain/drawing";
import { MissingDrawing, TrashedDrawing } from "./DrawingNotices";
import { Editor } from "./Editor";
import { type LoadedDrawing, useLoadedDrawing } from "./useLoadedDrawing";

/** The same drawing with its trash flag cleared, so the editor can open without loading it again. */
const undeleted = (loaded: LoadedDrawing): LoadedDrawing => ({
  ...loaded,
  meta: { ...loaded.meta, deletedAt: null },
});

/** Loads the drawing and handles the states around it: loading, missing, or in Recently deleted. */
export function DrawingLoader({
  drawingId,
  onReload,
}: {
  drawingId: DrawingId;
  onReload: () => void;
}) {
  const [loaded, setLoaded] = useLoadedDrawing(drawingId);

  if (loaded === null) return <div className="editor-message">Loading...</div>;
  if (loaded === "missing") return <MissingDrawing />;
  if (loaded.meta.deletedAt !== null) {
    return (
      <TrashedDrawing
        id={drawingId}
        loaded={loaded}
        onRestored={() => setLoaded(undeleted(loaded))}
      />
    );
  }
  return (
    <Editor
      key={loaded.meta.id}
      initialMeta={loaded.meta}
      content={loaded.content}
      onReload={onReload}
    />
  );
}
