import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { DrawingContent, DrawingId } from "../../domain/drawing";
import { HistoryPanel } from "../history/HistoryPanel";
import { EditorCanvas } from "./EditorCanvas";
import type { SaveController } from "./SaveController";

interface EditorBodyProps {
  content: DrawingContent;
  name: string;
  controller: SaveController;
  presenting: boolean;
  drawingId: DrawingId;
  historyOpen: boolean;
  onCloseHistory: () => void;
  onApi: (api: ExcalidrawImperativeAPI) => void;
  onReload: () => void;
}

/** The canvas, with the version history panel beside it when open. The panel is hidden while presenting. */
export function EditorBody(props: EditorBodyProps) {
  const { content, name, controller, presenting, drawingId, historyOpen } = props;
  return (
    <div className="editor-body">
      <EditorCanvas
        content={content}
        name={name}
        controller={controller}
        presenting={presenting}
        onApi={props.onApi}
      />
      {historyOpen && !presenting && (
        <HistoryPanel
          drawingId={drawingId}
          flush={controller.flush}
          onRestored={props.onReload}
          onClose={props.onCloseHistory}
        />
      )}
    </div>
  );
}
