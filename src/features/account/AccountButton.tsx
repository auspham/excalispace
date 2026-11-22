import { Cloud, CloudOff } from "lucide-react";
import { IconButton } from "../../shared/IconButton";
import { useShell } from "../../shell/ShellContext";
import { useAccount } from "./AccountContext";

/** The footer button that opens the sync settings. It shows a crossed cloud when sync cannot reach GitHub. */
export function AccountButton() {
  const { syncStatus } = useAccount();
  const { openSettings } = useShell();
  const Icon = syncStatus.state === "offline" || syncStatus.state === "error" ? CloudOff : Cloud;

  return (
    <IconButton label="GitHub sync" onClick={openSettings}>
      <Icon size={16} strokeWidth={1.75} />
    </IconButton>
  );
}
