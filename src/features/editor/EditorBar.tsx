import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { History, Presentation as PresentationIcon } from "lucide-react";
import type { FolderMeta } from "../../domain/folder";
import type { SaveStatus } from "../../domain/drawing";
import { classNames } from "../../shared/classNames";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { CloudStatusBadge } from "../account/CloudStatusBadge";
import { ExportMenu } from "../export/ExportMenu";
import type { Presentation } from "../presentation/usePresentation";
import { EditorBreadcrumbs } from "./EditorBreadcrumbs";
import { SaveStatusBadge } from "./SaveStatusBadge";

interface EditorBarProps {
  name: string;
  trail: readonly FolderMeta[];
  api: ExcalidrawImperativeAPI | null;
  presentation: Presentation;
  historyOpen: boolean;
  onToggleHistory: () => void;
  status: SaveStatus;
  onRetrySave: () => void;
}

/** Starts the presentation, or says why it cannot. */
function PresentButton({ api, presentation }: Pick<EditorBarProps, "api" | "presentation">) {
  const present = () => {
    if (!presentation.start())
      window.alert("There is nothing to present yet. Draw something first.");
  };
  return (
    <button
      type="button"
      className="icon-button"
      disabled={!api}
      onClick={present}
      aria-label="Present"
      title="Present (each frame becomes a slide)"
    >
      <PresentationIcon size={17} strokeWidth={1.75} />
    </button>
  );
}

/** Opens and closes the version history panel. */
function HistoryButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={classNames("icon-button", open && "pressed")}
      onClick={onToggle}
      aria-label="Version history"
      aria-pressed={open}
      title="Version history"
    >
      <History size={17} strokeWidth={1.75} />
    </button>
  );
}

/** The bar above the canvas: where the drawing is, and the buttons for presenting, exporting, history and saving. */
export function EditorBar({
  name,
  trail,
  api,
  presentation,
  historyOpen,
  onToggleHistory,
  status,
  onRetrySave,
}: EditorBarProps) {
  return (
    <header className="editor-bar">
      <SidebarToggle onlyWhenClosed />
      <EditorBreadcrumbs trail={trail} name={name} />
      <PresentButton api={api} presentation={presentation} />
      <ExportMenu api={api} name={name} />
      <HistoryButton open={historyOpen} onToggle={onToggleHistory} />
      <CloudStatusBadge />
      <SaveStatusBadge status={status} onRetry={onRetrySave} />
    </header>
  );
}
