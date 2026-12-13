import { z } from "zod";
import { NetworkError, SessionEndedError } from "../sync/RemoteStore";

/** What the server hands out: an access token for GitHub's API, when it expires, and whose it is. */
const tokenSchema = z.object({
  accessToken: z.string(),
  expiresAt: z.number(),
  login: z.string(),
});
export type AuthToken = z.infer<typeof tokenSchema>;

/** There is no valid session, so the user has to sign in. */
export class SignedOutError extends SessionEndedError {
  constructor() {
    super("You are signed out");
  }
}

/** A token with less than this left is asked for again, so a request never starts with one about to expire. */
const EXPIRY_MARGIN_MS = 5 * 60 * 1000;
const LOCK_NAME = "excalispace-token";

/** Anything that can supply a current token. GitHub calls only depend on this. */
export interface TokenSource {
  get(): Promise<AuthToken>;
  /** Forget the token, because GitHub rejected it. */
  invalidate(): void;
}

/** Runs `task` while holding a lock shared by every tab, where the browser has locks. */
const exclusively = <T>(task: () => Promise<T>): Promise<T> =>
  "locks" in navigator ? navigator.locks.request(LOCK_NAME, task) : task();

async function requestToken(fetchFn: typeof fetch): Promise<AuthToken> {
  const response = await fetchFn("/api/auth/token", { method: "POST" }).catch(() => {
    throw new NetworkError("Could not reach the sign-in service");
  });
  if (response.status === 401) throw new SignedOutError();
  if (!response.ok) throw new Error(`Sign-in service answered ${response.status}`);
  return tokenSchema.parse(await response.json());
}

/**
 * Gets tokens from the server, and reuses the one in memory until it is close to expiring. The
 * server refreshes GitHub's single-use refresh tokens, so the lock keeps tabs from refreshing at
 * the same moment and invalidating each other.
 */
export class ServerTokenSource implements TokenSource {
  private current: AuthToken | null = null;

  constructor(
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
    private readonly now: () => number = Date.now,
  ) {}

  get(): Promise<AuthToken> {
    return exclusively(async () => {
      if (this.current && this.current.expiresAt - this.now() > EXPIRY_MARGIN_MS)
        return this.current;
      this.current = await requestToken(this.fetchFn);
      return this.current;
    });
  }

  invalidate(): void {
    this.current = null;
  }
}

/** Sends the browser to GitHub to sign in. It comes back to the app when done. */
export const startSignIn = (): void => window.location.assign("/api/auth/login");

/** Ends the session. */
export async function signOut(fetchFn: typeof fetch = (...args) => fetch(...args)): Promise<void> {
  await fetchFn("/api/auth/logout", { method: "POST" });
}
