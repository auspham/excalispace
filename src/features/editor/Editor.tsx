import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useRef, useState } from "react";
import type { DrawingContent, DrawingMeta } from "../../domain/drawing";
import { classNames } from "../../shared/classNames";
import { LaserOverlay } from "../presentation/LaserOverlay";
import { PresentationControls } from "../presentation/PresentationControls";
import { usePresentation } from "../presentation/usePresentation";
import { useAccount } from "../account/AccountContext";
import { EditorBar } from "./EditorBar";
import { EditorBody } from "./EditorBody";
import { useDrawingLocation } from "./useDrawingLocation";
import { useInitialThumbnail } from "./useInitialThumbnail";
import { useSaveController } from "./useSaveController";
import { useReloadOnRemoteChange } from "./useReloadOnRemoteChange";
import { useSaveLifecycle } from "./useSaveLifecycle";
import { useShapeSwitchKey } from "./useShapeSwitchKey";

interface EditorProps {
  initialMeta: DrawingMeta;
  content: DrawingContent;
  onReload: () => void;
}

/**
 * The editor for one loaded drawing: Excalidraw plus saving, history, export and presentation.
 * Excalidraw starts from the stored content and then owns the live scene. The save controller
 * watches it and writes changes back.
 */
export function Editor({ initialMeta, content, onReload }: EditorProps) {
  const { name, trail } = useDrawingLocation(initialMeta);
  const { controller, status } = useSaveController(initialMeta, content);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const presentation = usePresentation(api, rootRef);
  const { syncNow } = useAccount();
  useSaveLifecycle(controller, syncNow);
  useShapeSwitchKey(api);
  useReloadOnRemoteChange(initialMeta.id, controller, onReload);
  useInitialThumbnail(controller, initialMeta, content);

  return (
    <div ref={rootRef} className={classNames("editor", presentation.presenting && "presenting")}>
      <EditorBar
        name={name}
        trail={trail}
        api={api}
        presentation={presentation}
        historyOpen={historyOpen}
        onToggleHistory={() => setHistoryOpen((open) => !open)}
        status={status}
        onRetrySave={() => void controller.flush()}
      />
      <EditorBody
        content={content}
        name={name}
        controller={controller}
        presenting={presentation.presenting}
        drawingId={initialMeta.id}
        historyOpen={historyOpen}
        onCloseHistory={() => setHistoryOpen(false)}
        onApi={setApi}
        onReload={onReload}
      />
      {presentation.presenting && presentation.laser && <LaserOverlay />}
      {presentation.presenting && <PresentationControls presentation={presentation} />}
    </div>
  );
}
