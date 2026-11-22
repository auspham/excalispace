import { useCallback, useEffect, useRef, useState } from "react";
import type { TokenSource } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { type SignInRedirect, consumeSignInRedirect } from "../../cloud/signInHint";
import type { AccountState } from "./accountModel";
import { loadAccount } from "./loadAccount";

let redirect: SignInRedirect | undefined;

/**
 * What the address said about signing in, read once for the page's life. Reading it removes it
 * from the address, and React may start the loader twice in development, so the result is kept.
 */
const pageRedirect = (): SignInRedirect => (redirect ??= consumeSignInRedirect());

const startingState = (): AccountState => {
  const { error } = pageRedirect();
  return error
    ? { status: "error", message: `GitHub sign-in failed (${error}).` }
    : { status: "loading" };
};

/**
 * Loads the account, and again whenever the tab comes back into view, which is how the app notices
 * the user has installed it on a repo in another tab. A failed sign-in is shown first instead of
 * being loaded over. `refresh` loads on request, and `set` lets the caller replace the state
 * directly, for example after signing out.
 */
export function useAccountLoader(tokens: TokenSource, client: GitHubClient) {
  const [state, set] = useState<AccountState>(startingState);
  const showingFailure = useRef(state.status === "error");

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void loadAccount(tokens, client).then((loaded) => {
        if (!cancelled) set(loaded);
      });
    const onVisible = () => document.visibilityState === "visible" && load();
    if (!showingFailure.current) load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tokens, client]);

  const refresh = useCallback(async () => set(await loadAccount(tokens, client)), [tokens, client]);
  return { state, set, refresh };
}
