import { Moon, Settings, Sun, Upload } from "lucide-react";
import { AccountButton } from "../../features/account/AccountButton";
import { IconButton } from "../../shared/IconButton";
import { useSettings } from "../../shared/settings";
import { useShell } from "../ShellContext";

/** Quick access to the theme, the settings dialog and importing a file. */
export function SidebarFooter() {
  const { appTheme, toggleAppTheme } = useSettings();
  const { openSettings, openImport } = useShell();
  const ThemeIcon = appTheme === "dark" ? Sun : Moon;

  return (
    <div className="sidebar-footer">
      <AccountButton />
      <div className="footer-actions">
        <IconButton label="Toggle theme" onClick={toggleAppTheme}>
          <ThemeIcon size={16} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Settings" onClick={openSettings}>
          <Settings size={16} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Import" onClick={() => openImport()}>
          <Upload size={16} strokeWidth={1.75} />
        </IconButton>
      </div>
    </div>
  );
}
