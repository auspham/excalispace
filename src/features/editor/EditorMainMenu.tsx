import { MainMenu } from "@excalidraw/excalidraw";
import type { Theme } from "../../shared/useTheme";

interface EditorMainMenuProps {
  onSave: () => void;
  onNew: () => void;
  onOpenLibrary: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onThemeChange: (theme: Theme) => void;
}

export function EditorMainMenu({
  onSave,
  onNew,
  onOpenLibrary,
  onRename,
  onDuplicate,
  onThemeChange,
}: EditorMainMenuProps) {
  return (
    <MainMenu>
      <MainMenu.Item onSelect={onSave} shortcut="Ctrl+S">
        Save
      </MainMenu.Item>
      <MainMenu.Item onSelect={onNew}>New drawing</MainMenu.Item>
      <MainMenu.Item onSelect={onOpenLibrary}>All drawings</MainMenu.Item>
      <MainMenu.Item onSelect={onRename}>Rename</MainMenu.Item>
      <MainMenu.Item onSelect={onDuplicate}>Duplicate</MainMenu.Item>
      <MainMenu.Separator />
      <MainMenu.DefaultItems.Export />
      <MainMenu.DefaultItems.SaveAsImage />
      <MainMenu.DefaultItems.ClearCanvas />
      <MainMenu.Separator />
      <MainMenu.DefaultItems.ToggleTheme onSelect={onThemeChange} />
      <MainMenu.DefaultItems.ChangeCanvasBackground />
    </MainMenu>
  );
}
