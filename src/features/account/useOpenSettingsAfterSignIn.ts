import { useEffect, useRef } from "react";
import { pageSignInRedirect } from "../../cloud/signInHint";
import { useShell } from "../../shell/ShellContext";
import { autoConnectTarget } from "./accountModel";
import { useAccount } from "./AccountContext";

/**
 * After GitHub sends the user back from signing in or installing, opens Settings if there is a
 * next step to take (install the app, or choose a repo), so they do not have to hunt for it. A
 * single repo is connected without asking, so that case needs no screen.
 */
export function useOpenSettingsAfterSignIn(): void {
  const { state } = useAccount();
  const { openSettings } = useShell();
  const redirect = pageSignInRedirect();
  const waiting = useRef(redirect.signedIn || redirect.installed);

  useEffect(() => {
    if (!waiting.current || state.status === "loading") return;
    const needsAction =
      state.status === "needs-install" ||
      (state.status === "choose-repo" && (!autoConnectTarget(state.repos) || !!state.notice));
    if (needsAction) openSettings();
    waiting.current = false;
  }, [state, openSettings]);
}
