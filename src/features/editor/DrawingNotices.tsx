import { Link } from "react-router";
import type { DrawingId } from "../../domain/drawing";
import { useLibrary } from "../library/LibraryContext";
import type { LoadedDrawing } from "./useLoadedDrawing";

/** Shown when the address points at a drawing that does not exist. */
export function MissingDrawing() {
  return (
    <div className="editor-message">
      <p>This drawing does not exist.</p>
      <Link to="/">Back to home</Link>
    </div>
  );
}

/** Shown instead of the editor while a drawing is in Recently deleted, with a way to bring it back. */
export function TrashedDrawing({
  id,
  loaded,
  onRestored,
}: {
  id: DrawingId;
  loaded: LoadedDrawing;
  onRestored: () => void;
}) {
  const { restoreDrawing } = useLibrary();

  return (
    <div className="editor-message">
      <p>"{loaded.meta.name}" is in Recently deleted.</p>
      <button
        type="button"
        className="button primary"
        onClick={() => void restoreDrawing(id).then(onRestored)}
      >
        Restore drawing
      </button>
      <Link to="/trash">Back to Recently deleted</Link>
    </div>
  );
}
