import { useShell } from "../../shell/ShellContext";
import { cloudBadge } from "./accountModel";
import { useAccount } from "./AccountContext";

/** A small pill by the save status showing whether the library is synced. Opens the sync settings. */
export function CloudStatusBadge() {
  const { state, syncStatus } = useAccount();
  const { openSettings } = useShell();
  if (state.status !== "ready") return null;
  const { label, tone } = cloudBadge(syncStatus);

  return (
    <button
      type="button"
      className={`save-status cloud-status save-status-${tone}`}
      onClick={openSettings}
      title={`GitHub sync: ${label}`}
    >
      <span className="save-status-dot" />
      {label}
    </button>
  );
}
