import { Excalidraw, WelcomeScreen } from "@excalidraw/excalidraw";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import type { DrawingContent, DrawingId, DrawingMeta } from "../../domain/drawing";
import { useSettings } from "../../shared/settings";
import { useShell } from "../../shell/ShellContext";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { ChevronRight, History, Presentation as PresentationIcon } from "lucide-react";
import { pathTo } from "../../domain/folderTree";
import { useLibrary } from "../library/LibraryContext";
import { useRepository } from "../../storage/RepositoryContext";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { EditorMainMenu } from "./EditorMainMenu";
import { ExportMenu } from "./ExportMenu";
import { HistoryPanel } from "./HistoryPanel";
import { LaserOverlay } from "./LaserOverlay";
import { PresentationControls } from "./PresentationControls";
import { usePresentation } from "./usePresentation";
import { SaveController } from "./SaveController";
import { SaveStatusBadge } from "./SaveStatusBadge";
import { generateThumbnail } from "./thumbnail";
import { useSaveStatus } from "./useSaveStatus";

interface LoadedDrawing {
  meta: DrawingMeta;
  content: DrawingContent;
}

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

function DrawingLoader({ drawingId, onReload }: { drawingId: DrawingId; onReload: () => void }) {
  const repository = useRepository();
  const { restoreDrawing } = useLibrary();
  const [loaded, setLoaded] = useState<LoadedDrawing | "missing" | null>(null);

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

  if (loaded === null) return <div className="editor-message">Loading...</div>;
  if (loaded !== "missing" && loaded.meta.deletedAt !== null) {
    return (
      <div className="editor-message">
        <p>"{loaded.meta.name}" is in Recently deleted.</p>
        <button
          type="button"
          className="button primary"
          onClick={() =>
            void restoreDrawing(drawingId).then(() =>
              setLoaded({ ...loaded, meta: { ...loaded.meta, deletedAt: null } }),
            )
          }
        >
          Restore drawing
        </button>
        <Link to="/trash">Back to Recently deleted</Link>
      </div>
    );
  }
  if (loaded === "missing") {
    return (
      <div className="editor-message">
        <p>This drawing does not exist.</p>
        <Link to="/">Back to home</Link>
      </div>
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

interface EditorProps {
  initialMeta: DrawingMeta;
  content: DrawingContent;
  onReload: () => void;
}

function Editor({ initialMeta, content, onReload }: EditorProps) {
  const repository = useRepository();
  const { drawings, folders } = useLibrary();
  const { canvasTheme, setCanvasPreference } = useSettings();
  const { openSettings } = useShell();
  const current = drawings?.find((meta) => meta.id === initialMeta.id);
  const name = current?.name ?? initialMeta.name;
  const trail = pathTo(folders, current?.folderId ?? initialMeta.folderId);

  const [controller] = useState(
    () =>
      new SaveController({
        repo: repository,
        id: initialMeta.id,
        baseline: content,
        generateThumbnail,
      }),
  );
  const status = useSaveStatus(controller);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const presentation = usePresentation(api, rootRef);

  const initialData = useMemo(
    () => ({
      elements: content.elements,
      appState: content.appState,
      files: content.files,
      scrollToContent: true,
    }),
    [content],
  );

  useEffect(() => {
    if (initialMeta.thumbnail !== null || !content.elements.some((element) => !element.isDeleted)) {
      return;
    }
    const timer = setTimeout(() => void controller.refreshThumbnail(), 1500);
    return () => clearTimeout(timer);
  }, [controller, initialMeta.thumbnail, content.elements]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isSave =
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "s";
      if (!isSave) return;
      event.preventDefault();
      event.stopPropagation();
      void controller.flush();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void controller.flush();
    };
    const onPageHide = () => void controller.flush();
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!controller.isPending()) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      void controller.flush();
    };
  }, [controller]);

  return (
    <div ref={rootRef} className={`editor${presentation.presenting ? " presenting" : ""}`}>
      <header className="editor-bar">
        <SidebarToggle onlyWhenClosed />
        <nav className="crumbs editor-crumbs" aria-label="Location">
          <Link to="/">Home</Link>
          {trail.map((folder) => (
            <span key={folder.id} className="crumb-part">
              <ChevronRight size={13} />
              <Link to={`/f/${folder.id}`}>{folder.name}</Link>
            </span>
          ))}
          <span className="crumb-part">
            <ChevronRight size={13} />
            <h1 className="editor-title" title={name}>
              {name}
            </h1>
          </span>
        </nav>
        <button
          type="button"
          className="icon-button"
          disabled={!api}
          onClick={() => {
            if (!presentation.start())
              window.alert("There is nothing to present yet. Draw something first.");
          }}
          aria-label="Present"
          title="Present (each frame becomes a slide)"
        >
          <PresentationIcon size={17} strokeWidth={1.75} />
        </button>
        <ExportMenu api={api} name={name} />
        <button
          type="button"
          className={`icon-button${historyOpen ? " pressed" : ""}`}
          onClick={() => setHistoryOpen((open) => !open)}
          aria-label="Version history"
          aria-pressed={historyOpen}
          title="Version history"
        >
          <History size={17} strokeWidth={1.75} />
        </button>
        <SaveStatusBadge status={status} onRetry={() => void controller.flush()} />
      </header>
      <div className="editor-body">
        <div className="editor-canvas">
          <Excalidraw
            excalidrawAPI={setApi}
            viewModeEnabled={presentation.presenting}
            zenModeEnabled={presentation.presenting}
            initialData={initialData}
            onChange={controller.onChange}
            onPointerUp={controller.onPointerUp}
            theme={canvasTheme}
            name={name}
            UIOptions={{
              canvasActions: { saveToActiveFile: false, loadScene: false, toggleTheme: true },
            }}
          >
            <EditorMainMenu
              onSave={() => void controller.flush()}
              onThemeChange={setCanvasPreference}
              onOpenSettings={openSettings}
            />
            <WelcomeScreen>
              <WelcomeScreen.Hints.MenuHint />
              <WelcomeScreen.Hints.ToolbarHint />
            </WelcomeScreen>
          </Excalidraw>
        </div>
        {historyOpen && !presentation.presenting && (
          <HistoryPanel
            drawingId={initialMeta.id}
            controller={controller}
            onRestored={onReload}
            onClose={() => setHistoryOpen(false)}
          />
        )}
      </div>
      {presentation.presenting && presentation.laser && <LaserOverlay />}
      {presentation.presenting && <PresentationControls presentation={presentation} />}
    </div>
  );
}
