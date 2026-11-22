import { useEffect, useState } from "react";
import { fetchFirstName } from "../../cloud/profile";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { parseJson } from "../../shared/json";
import type { AccountState } from "./accountModel";

const KEY = "excalispace:first-name";

/** The name found last time, so the greeting does not change a moment after the page opens. */
const remembered = (): string | null => {
  try {
    const value = parseJson(localStorage.getItem(KEY) ?? "");
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
};

const remember = (name: string | null): void => {
  try {
    if (name) localStorage.setItem(KEY, JSON.stringify(name));
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
};

/**
 * The signed in user's first name, for greeting them. Null while signed out. It is looked up once
 * per sign in and remembered, and forgotten when the user signs out.
 */
export function useFirstName(state: AccountState, client: GitHubClient): string | null {
  const [name, setName] = useState<string | null>(remembered);
  const signedIn = "login" in state;

  useEffect(() => {
    if (!signedIn) {
      remember(null);
      return;
    }
    let cancelled = false;
    void fetchFirstName(client)
      .then((found) => {
        remember(found);
        if (!cancelled) setName(found);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn, client]);

  return signedIn ? name : null;
}
