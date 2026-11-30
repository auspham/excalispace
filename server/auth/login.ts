import type { Context } from "../env";
import { redirect } from "../http";
import { OAUTH_COOKIE, OAUTH_MAX_AGE_SECONDS } from "../session/session";
import { sealedCookie } from "../session/sealedCookie";
import { challengeOf, randomToken } from "./pkce";

const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";

/** Where GitHub sends the user back to after they approve. */
export const callbackUrl = (request: Request): string =>
  `${new URL(request.url).origin}/api/auth/callback`;

/** Starts signing in: remembers a secret for this attempt, then sends the user to GitHub. */
export async function handleLogin({ request, env }: Context): Promise<Response> {
  // Without the secrets GitHub would be sent `client_id=undefined` and show a 404.
  if (!env.GITHUB_CLIENT_ID) return redirect("/?auth-error=not_configured");
  const state = randomToken();
  const verifier = randomToken();
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  url.searchParams.set("redirect_uri", callbackUrl(request));
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", await challengeOf(verifier));
  url.searchParams.set("code_challenge_method", "S256");
  const cookie = await sealedCookie(env, OAUTH_COOKIE, { state, verifier }, OAUTH_MAX_AGE_SECONDS);
  return redirect(url.toString(), [cookie]);
}
