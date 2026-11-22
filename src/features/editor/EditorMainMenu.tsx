import { MainMenu } from "@excalidraw/excalidraw";
import type { Theme } from "../../shared/settingsModel";

interface EditorMainMenuProps {
  onSave: () => void;
  onThemeChange: (theme: Theme) => void;
  onOpenSettings: () => void;
}

/**
 * Excalidraw's hamburger menu, trimmed to what makes sense here. New, open and rename live in the
 * sidebar, and loading a file over the current drawing is left out because it would silently
 * replace saved work.
 */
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
