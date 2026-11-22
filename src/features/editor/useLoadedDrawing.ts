import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import type { DrawingContent, DrawingId, DrawingMeta } from "../../domain/drawing";
import { useRepository } from "../../storage/RepositoryContext";

/** A drawing's metadata and content, loaded together. */
export interface LoadedDrawing {
  meta: DrawingMeta;
  content: DrawingContent;
}

/** What loading a drawing has produced so far: nothing yet (null), the drawing, or that it is missing. */
export type LoadState = LoadedDrawing | "missing" | null;

/** Loads a drawing by id. The setter lets the page update it, for example after restoring it from the trash. */
export function useLoadedDrawing(
  drawingId: DrawingId,
): [LoadState, Dispatch<SetStateAction<LoadState>>] {
  const repository = useRepository();
  const [loaded, setLoaded] = useState<LoadState>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([repository.getMeta(drawingId), repository.get(drawingId)]).then(
      ([meta, content]) => {
        if (!cancelled) setLoaded(meta && content ? { meta, content } : "missing");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [drawingId, repository]);

  return [loaded, setLoaded];
}
