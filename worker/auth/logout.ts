import type { Context } from "../env";
import { failure, isSameOrigin, json } from "../http";
import { clearCookie } from "../session/cookies";
import { OAUTH_COOKIE, SESSION_COOKIE } from "../session/session";

/** Signs out by removing the cookies. GitHub's tokens simply expire. */
export async function handleLogout({ request }: Context): Promise<Response> {
  if (!isSameOrigin(request)) return failure("bad_origin", 403);
  return json({ ok: true }, 200, [clearCookie(SESSION_COOKIE), clearCookie(OAUTH_COOKIE)]);
}
