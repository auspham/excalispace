import { MainMenu } from "@excalidraw/excalidraw";
import type { Theme } from "../../shared/useTheme";

interface EditorMainMenuProps {
  onSave: () => void;
  onThemeChange: (theme: Theme) => void;
}

export function EditorMainMenu({ onSave, onThemeChange }: EditorMainMenuProps) {
  return (
    <MainMenu>
      <MainMenu.Item onSelect={onSave} shortcut="Ctrl+S">
        Save
      </MainMenu.Item>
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
