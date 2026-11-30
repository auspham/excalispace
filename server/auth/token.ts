import type { Context } from "../env";
import { failure, isSameOrigin, json } from "../http";
import { OAuthError, refreshTokens } from "../github/oauthClient";
import { clearCookie } from "../session/cookies";
import { readSealed, sealedCookie } from "../session/sealedCookie";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  type Session,
  sessionFrom,
  sessionSchema,
} from "../session/session";

/** A token with less than this left is replaced, so the page never gets one about to expire. */
const REFRESH_WITHIN_MS = 10 * 60 * 1000;

const answer = (session: Session, cookies: string[] = []): Response =>
  json(
    { accessToken: session.accessToken, expiresAt: session.accessExpiresAt, login: session.login },
    200,
    cookies,
  );

/** The session with new tokens, or null when GitHub refuses the refresh token. */
async function refreshed(ctx: Context, session: Session): Promise<Session | null> {
  try {
    return sessionFrom(await refreshTokens(ctx, session.refreshToken), session.login);
  } catch (error) {
    if (error instanceof OAuthError) return null;
    throw error;
  }
}

/**
 * Hands the page an access token for calling GitHub directly. It refreshes first when the token is
 * close to expiring, and stores the new tokens in the cookie because refresh tokens work only once.
 * If GitHub refuses the refresh token the session is cleared and the page must sign in again.
 */
export async function handleToken(ctx: Context): Promise<Response> {
  const { request, env } = ctx;
  if (!isSameOrigin(request)) return failure("bad_origin", 403);
  const session = await readSealed(request, env, SESSION_COOKIE, sessionSchema);
  if (!session) return failure("signed_out", 401);
  if (session.accessExpiresAt - ctx.now() > REFRESH_WITHIN_MS) return answer(session);
  if (session.refreshExpiresAt <= ctx.now()) {
    return failure("signed_out", 401, [clearCookie(SESSION_COOKIE)]);
  }
  const next = await refreshed(ctx, session);
  if (!next) return failure("bad_refresh_token", 401, [clearCookie(SESSION_COOKIE)]);
  return answer(next, [await sealedCookie(env, SESSION_COOKIE, next, SESSION_MAX_AGE_SECONDS)]);
}
