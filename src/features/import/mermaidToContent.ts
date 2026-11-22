import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { DrawingContent } from "../../domain/drawing";

/**
 * Turns Mermaid code into editable Excalidraw shapes, the way the editor's own Mermaid import
 * does. The converter is large, so it is loaded only when someone imports Mermaid. A syntax error
 * rejects with Mermaid's own message, which says where the mistake is.
 */
export async function mermaidToContent(code: string): Promise<DrawingContent> {
  const { parseMermaidToExcalidraw } = await import("@excalidraw/mermaid-to-excalidraw");
  const { elements, files } = await parseMermaidToExcalidraw(code);
  return {
    elements: convertToExcalidrawElements(elements, { regenerateIds: true }),
    appState: {},
    files: files ?? {},
  };
}
