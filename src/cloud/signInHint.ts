const KEY = "excalispace:signed-in";

/** What the page learned from the address it was opened with, after GitHub sent the user back. */
export interface SignInRedirect {
  signedIn: boolean;
  /** The Worker's reason when sign-in failed. */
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

export const clearSignedIn = (): void => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    return;
  }
};

/**
 * Reads the `?signed-in=1` or `?auth-error=` that the sign-in callback adds to the address, and
 * removes it so a reload does not repeat it. Remembers a successful sign-in.
 */
export function consumeSignInRedirect(): SignInRedirect {
  const url = new URL(window.location.href);
  const signedIn = url.searchParams.has("signed-in");
  const error = url.searchParams.get("auth-error");
  if (!signedIn && error === null) return { signedIn: false, error: null };
  url.searchParams.delete("signed-in");
  url.searchParams.delete("auth-error");
  window.history.replaceState(window.history.state, "", url);
  if (signedIn) markSignedIn();
  return { signedIn, error };
}
