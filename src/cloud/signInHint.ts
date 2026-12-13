const KEY = "excalispace:signed-in";

/** What the page learned from the address it was opened with, after GitHub sent the user back. */
export interface SignInRedirect {
  signedIn: boolean;
  /** The user has just installed the GitHub App. */
  installed: boolean;
  /** The server's reason when sign-in failed. */
  error: string | null;
}

/**
 * Remembers that this browser has signed in, so a visitor who never did is not sent to the token
 * route, where a 401 would show up as an error in their console. Storage may be unavailable, in
 * which case nothing is remembered and the user simply stays signed out.
 */
export const hasSignedInHint = (): boolean => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export const markSignedIn = (): void => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    return;
  }
};

const LOGIN_KEY = "excalispace:login";

/** The username last seen, so the account can still be shown when the network is down. */
export const readLoginHint = (): string | null => {
  try {
    return localStorage.getItem(LOGIN_KEY);
  } catch {
    return null;
  }
};

export const writeLoginHint = (login: string): void => {
  try {
    localStorage.setItem(LOGIN_KEY, login);
  } catch {
    return;
  }
};

export const clearSignedIn = (): void => {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(LOGIN_KEY);
  } catch {
    return;
  }
};

/**
 * Reads the `?signed-in=1`, `?installed=1` or `?auth-error=` that GitHub and the callback add to the address, and
 * removes it so a reload does not repeat it. Remembers a successful sign-in.
 */
export function consumeSignInRedirect(): SignInRedirect {
  const url = new URL(window.location.href);
  const signedIn = url.searchParams.has("signed-in");
  const installed = url.searchParams.has("installed");
  const error = url.searchParams.get("auth-error");
  if (!signedIn && !installed && error === null) return { signedIn, installed, error };
  url.searchParams.delete("signed-in");
  url.searchParams.delete("installed");
  url.searchParams.delete("auth-error");
  window.history.replaceState(window.history.state, "", url);
  if (signedIn) markSignedIn();
  return { signedIn, installed, error };
}

let seen: SignInRedirect | undefined;

/**
 * What the address said about signing in, read once for the page's life. Reading it removes it
 * from the address, and React may start things twice in development, so the result is kept.
 */
export const pageSignInRedirect = (): SignInRedirect => (seen ??= consumeSignInRedirect());
