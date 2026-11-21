import { MainMenu } from "@excalidraw/excalidraw";
import type { Theme } from "../../shared/appearanceModel";

interface EditorMainMenuProps {
  onSave: () => void;
  onThemeChange: (theme: Theme) => void;
  onOpenSettings: () => void;
}

export function EditorMainMenu({ onSave, onThemeChange, onOpenSettings }: EditorMainMenuProps) {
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
      <MainMenu.Separator />
      <MainMenu.Item onSelect={onOpenSettings}>Appearance settings...</MainMenu.Item>
    </MainMenu>
  );
}
