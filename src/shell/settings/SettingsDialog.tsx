import { X } from "lucide-react";
import { IconButton } from "../../shared/IconButton";
import { useModalDialog } from "../../shared/useModalDialog";
import { useShell } from "../ShellContext";
import { AccountSection } from "../../features/account/AccountSection";
import { AppearanceSection } from "./AppearanceSection";
import { DataSection } from "./DataSection";
import { LibrarySettingsSection } from "./LibrarySettingsSection";

/**
 * The settings modal. It uses the native dialog element, which provides Escape to close, focus
 * trapping and the backdrop. The open state lives in the shell context so any part of the app can
 * open it.
 */
export function SettingsDialog() {
  const { settingsOpen, closeSettings } = useShell();
  const ref = useModalDialog(settingsOpen);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="settings-title"
      onClose={closeSettings}
      onClick={(event) => event.target === ref.current && closeSettings()}
    >
      <div className="dialog-panel">
        <header className="dialog-header">
          <h2 id="settings-title">Settings</h2>
          <IconButton label="Close settings" onClick={closeSettings}>
            <X size={17} strokeWidth={1.75} />
          </IconButton>
        </header>
        <AppearanceSection />
        <LibrarySettingsSection />
        <AccountSection />
        <DataSection />
      </div>
    </dialog>
  );
}
