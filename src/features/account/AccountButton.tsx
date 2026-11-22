import { User } from "lucide-react";
import { IconButton } from "../../shared/IconButton";
import { useShell } from "../../shell/ShellContext";
import { useAccount } from "./AccountContext";

/** The signed in user's GitHub avatar, or a plain user icon when signed out. Opens the sync settings. */
export function AccountButton() {
  const { state } = useAccount();
  const { openSettings } = useShell();
  const login = "login" in state ? state.login : null;

  return (
    <IconButton label={login ? `GitHub: ${login}` : "Sign in with GitHub"} onClick={openSettings}>
      {login ? (
        <img
          className="avatar"
          src={`https://github.com/${login}.png?size=48`}
          alt=""
          width={20}
          height={20}
        />
      ) : (
        <User size={16} strokeWidth={1.75} />
      )}
    </IconButton>
  );
}
