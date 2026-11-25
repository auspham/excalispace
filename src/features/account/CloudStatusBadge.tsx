import { useShell } from "../../shell/ShellContext";
import { accountBadge } from "./accountModel";
import { useAccount } from "./AccountContext";

/**
 * A small pill by the save status showing whether the library is synced, or inviting the user to
 * sign in. Opens the sync settings, which offer the sign in when signed out.
 */
export function CloudStatusBadge() {
  const { state, syncStatus } = useAccount();
  const { openSettings } = useShell();
  const badge = accountBadge(state, syncStatus);
  if (!badge) return null;

  return (
    <button
      type="button"
      className={`save-status cloud-status save-status-${badge.tone}`}
      onClick={openSettings}
      title={badge.title}
    >
      <span className="save-status-dot" />
      {badge.label}
    </button>
  );
}
