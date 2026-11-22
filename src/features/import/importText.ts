import type { FolderId } from "../../domain/folder";
import type { LibraryRepository } from "../../storage/LibraryRepository";
import { importFile } from "../library/libraryTransfer";
import { mermaidToContent } from "./mermaidToContent";
import { detectTextKind, mermaidDrawingName, stripCodeFence } from "./textKind";

type Navigate = (to: string) => void;

/** A readable reason for a failure, taken from the error when it has one. */
const reasonOf = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : "That could not be converted.";

/**
 * Creates a drawing from pasted text: Mermaid code becomes shapes, and JSON is imported as a
 * drawing or a library backup. Returns a message for the user when it fails, so the dialog can
 * show it next to the text, or null on success.
 */
export async function importText(
  repository: LibraryRepository,
  navigate: Navigate,
  text: string,
  folderId: FolderId | null,
): Promise<string | null> {
  const kind = detectTextKind(text);
  if (kind === "empty") return "Paste some Mermaid code or Excalidraw JSON first.";
  const body = stripCodeFence(text);
  try {
    if (kind === "excalidraw") {
      await importFile(repository, navigate, new File([body], "Pasted drawing.excalidraw"), {
        folderId,
        open: true,
      });
      return null;
    }
    const content = await mermaidToContent(body);
    const meta = await repository.create(mermaidDrawingName(body), content, folderId);
    navigate(`/d/${meta.id}`);
    return null;
  } catch (error) {
    return reasonOf(error);
  }
}
