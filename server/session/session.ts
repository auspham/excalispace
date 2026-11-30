import { z } from "zod";
import type { TokenSet } from "../github/oauthClient";

/** The cookies' names. */
export const SESSION_COOKIE = "session";
export const OAUTH_COOKIE = "oauth";

/** The refresh token lasts six months, so the session cookie does too. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

/** What the session cookie holds: GitHub's tokens, when they expire, and who is signed in. */
export const sessionSchema = z.object({
  accessToken: z.string(),
  accessExpiresAt: z.number(),
  refreshToken: z.string(),
  refreshExpiresAt: z.number(),
  login: z.string(),
});
export type Session = z.infer<typeof sessionSchema>;

/** The sign-in attempt in progress, kept for ten minutes: the anti-forgery state and PKCE verifier. */
export const oauthSchema = z.object({ state: z.string(), verifier: z.string() });
export const OAUTH_MAX_AGE_SECONDS = 600;

/** A session from freshly issued tokens. */
export const sessionFrom = (tokens: TokenSet, login: string): Session => ({ ...tokens, login });
