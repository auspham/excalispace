import { Excalidraw, WelcomeScreen } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useMemo } from "react";
import type { DrawingContent } from "../../domain/drawing";
import { useSettings } from "../../shared/settings";
import { useAccount } from "../account/AccountContext";
import { useShell } from "../../shell/ShellContext";
import { EditorMainMenu } from "./EditorMainMenu";
import type { SaveController } from "./SaveController";

interface EditorCanvasProps {
  content: DrawingContent;
  name: string;
  controller: SaveController;
  presenting: boolean;
  onApi: (api: ExcalidrawImperativeAPI) => void;
}

/**
 * Excalidraw itself, started from the stored content. Its own save-to-file and open-file actions
 * are off because this app handles storage. Its theme toggle is turned back on: Excalidraw hides it
 * whenever the theme is controlled from outside, and here it changes the canvas theme.
 */
export function EditorCanvas({ content, name, controller, presenting, onApi }: EditorCanvasProps) {
  const { canvasTheme, setCanvasPreference } = useSettings();
  const { openSettings } = useShell();
  const { syncNow } = useAccount();
  // Scroll to the content on open instead of restoring a saved viewport, so a drawing always opens
  // centred on what is in it.
  const initialData = useMemo(() => ({ ...content, scrollToContent: true }), [content]);

  return (
    <div className="editor-canvas">
      <Excalidraw
        excalidrawAPI={onApi}
        viewModeEnabled={presenting}
        zenModeEnabled={presenting}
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
          onSave={() => void controller.flush().then(syncNow)}
          onThemeChange={setCanvasPreference}
          onOpenSettings={openSettings}
        />
        <WelcomeScreen>
          <WelcomeScreen.Hints.MenuHint />
          <WelcomeScreen.Hints.ToolbarHint />
        </WelcomeScreen>
      </Excalidraw>
    </div>
  );
}
