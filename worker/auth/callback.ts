import type { Context } from "../env";
import { redirect } from "../http";
import { OAuthError, exchangeCode, fetchLogin } from "../github/oauthClient";
import { clearCookie } from "../session/cookies";
import { readSealed, sealedCookie } from "../session/sealedCookie";
import {
  OAUTH_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  oauthSchema,
  sessionFrom,
} from "../session/session";
import { callbackUrl } from "./login";

/** Sends the user back to the app. `?auth-error=` tells the page why sign-in failed. */
const backToApp = (error: string | null, cookies: string[]): Response =>
  redirect(error ? `/?auth-error=${encodeURIComponent(error)}` : "/?signed-in=1", cookies);

/**
 * Finishes signing in. GitHub also sends people here after they install the app, when the app asks
 * for authorization during installation. That visit carries `installation_id` and no sign-in of
 * ours, so it just returns to the app, which then looks for the newly installed repos.
 * The `state` from the URL must match the one stored when sign-in began,
 * which stops someone else's sign-in being forced onto this browser. Then the code becomes tokens
 * and the tokens are stored in the encrypted session cookie.
 */
export async function handleCallback(ctx: Context): Promise<Response> {
  const { request, env } = ctx;
  const url = new URL(request.url);
  if (url.searchParams.has("installation_id")) return redirect("/?installed=1");
  const attempt = await readSealed(request, env, OAUTH_COOKIE, oauthSchema);
  const code = url.searchParams.get("code");
  const clearAttempt = clearCookie(OAUTH_COOKIE);
  if (!attempt || !code || url.searchParams.get("state") !== attempt.state) {
    return backToApp("invalid_state", [clearAttempt]);
  }
  try {
    const tokens = await exchangeCode(ctx, code, attempt.verifier, callbackUrl(request));
    const session = sessionFrom(tokens, await fetchLogin(ctx, tokens.accessToken));
    const cookie = await sealedCookie(env, SESSION_COOKIE, session, SESSION_MAX_AGE_SECONDS);
    return backToApp(null, [clearAttempt, cookie]);
  } catch (error) {
    return backToApp(error instanceof OAuthError ? error.code : "failed", [clearAttempt]);
  }
}
