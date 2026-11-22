import { User } from "lucide-react";
import { useState } from "react";
import { useShell } from "../../shell/ShellContext";
import { useAccount } from "./AccountContext";

/**
 * A circle at the right end of the sidebar footer. It holds the signed in user's GitHub avatar, or
 * a plain user icon when signed out or when the avatar cannot be loaded, for example offline. Opens
 * the sync settings.
 */
export function AccountButton() {
  const { state } = useAccount();
  const { openSettings } = useShell();
  const [broken, setBroken] = useState(false);
  const login = "login" in state ? state.login : null;
  const label = login ? `GitHub: ${login}` : "Sign in with GitHub";

  return (
    <button
      type="button"
      className="account-avatar"
      onClick={openSettings}
      aria-label={label}
      title={label}
    >
      {login && !broken ? (
        <img
          src={`https://github.com/${login}.png?size=56`}
          alt=""
          width={28}
          height={28}
          onError={() => setBroken(true)}
        />
      ) : (
        <User size={15} strokeWidth={1.75} />
      )}
    </button>
  );
}
