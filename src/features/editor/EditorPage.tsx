import { Excalidraw, WelcomeScreen } from "@excalidraw/excalidraw";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { DrawingContent, DrawingId, DrawingMeta } from "../../domain/drawing";
import { useTheme } from "../../shared/useTheme";
import { useRepository } from "../../storage/RepositoryContext";
import { EditorMainMenu } from "./EditorMainMenu";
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
  return <DrawingLoader key={drawingId} drawingId={drawingId as DrawingId} />;
}

function DrawingLoader({ drawingId }: { drawingId: DrawingId }) {
  const repository = useRepository();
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
  if (loaded === "missing") {
    return (
      <div className="editor-message">
        <p>This drawing does not exist.</p>
        <Link to="/">Back to all drawings</Link>
      </div>
    );
  }
  return <Editor key={loaded.meta.id} initialMeta={loaded.meta} content={loaded.content} />;
}

interface EditorProps {
  initialMeta: DrawingMeta;
  content: DrawingContent;
}

function Editor({ initialMeta, content }: EditorProps) {
  const repository = useRepository();
  const navigate = useNavigate();
  const [theme, setTheme] = useTheme();
  const [name, setName] = useState(initialMeta.name);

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

  const leaveTo = async (action: () => Promise<string>) => {
    await controller.flush();
    navigate(await action());
  };

  const handleRename = async () => {
    const next = window.prompt("Rename drawing", name)?.trim();
    if (!next || next === name) return;
    await controller.flush();
    await repository.rename(initialMeta.id, next);
    setName(next);
  };

  return (
    <div className="editor">
      <Excalidraw
        initialData={initialData}
        onChange={controller.onChange}
        theme={theme}
        name={name}
        UIOptions={{ canvasActions: { saveToActiveFile: false, loadScene: false } }}
        renderTopRightUI={() => (
          <SaveStatusBadge status={status} onRetry={() => void controller.flush()} />
        )}
      >
        <EditorMainMenu
          onSave={() => void controller.flush()}
          onNew={() => void leaveTo(async () => `/d/${(await repository.create()).id}`)}
          onOpenLibrary={() => void leaveTo(async () => "/")}
          onRename={() => void handleRename()}
          onDuplicate={() =>
            void leaveTo(async () => `/d/${(await repository.duplicate(initialMeta.id)).id}`)
          }
          onThemeChange={setTheme}
        />
        <WelcomeScreen>
          <WelcomeScreen.Hints.MenuHint />
          <WelcomeScreen.Hints.ToolbarHint />
        </WelcomeScreen>
      </Excalidraw>
    </div>
  );
}
