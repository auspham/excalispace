import { useCallback, useEffect, useState } from "react";
import type { TokenSource } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import type { AccountState } from "./accountModel";
import { loadAccount } from "./loadAccount";

/**
 * Loads the account, and again whenever the tab comes back into view, which is how the app notices
 * the user has installed it on a repo in another tab. `refresh` loads on request, and `set` lets
 * the caller replace the state directly, for example after signing out.
 */
export function useAccountLoader(tokens: TokenSource, client: GitHubClient) {
  const [state, set] = useState<AccountState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void loadAccount(tokens, client).then((loaded) => {
        if (!cancelled) set(loaded);
      });
    const onVisible = () => document.visibilityState === "visible" && load();
    load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tokens, client]);

  const refresh = useCallback(async () => set(await loadAccount(tokens, client)), [tokens, client]);
  return { state, set, refresh };
}
