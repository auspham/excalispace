import { useState } from "react";
import type { DrawingContent, DrawingMeta, SaveStatus } from "../../domain/drawing";
import { useRepository } from "../../storage/RepositoryContext";
import { SaveController } from "./SaveController";
import { generateThumbnail } from "./thumbnail";
import { useSaveStatus } from "./useSaveStatus";

/**
 * Creates the save controller for a drawing, once, and follows its status. Its baseline is the
 * content the editor opened with, so Excalidraw's first change event on mount is not mistaken for
 * an edit.
 */
export function useSaveController(
  meta: DrawingMeta,
  content: DrawingContent,
): { controller: SaveController; status: SaveStatus } {
  const repository = useRepository();
  const [controller] = useState(
    () =>
      new SaveController({ repo: repository, id: meta.id, baseline: content, generateThumbnail }),
  );
  return { controller, status: useSaveStatus(controller) };
}
