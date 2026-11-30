import { handleCallback } from "./auth/callback";
import { handleLogin } from "./auth/login";
import { handleLogout } from "./auth/logout";
import { handleToken } from "./auth/token";
import { handleConfig } from "./config";
import type { Context } from "./env";
import { failure } from "./http";

type Handler = (ctx: Context) => Promise<Response>;

/** The API routes, keyed by method and path. */
const ROUTES = new Map<string, Handler>([
  ["GET /api/config", handleConfig],
  ["GET /api/auth/login", handleLogin],
  ["GET /api/auth/callback", handleCallback],
  ["POST /api/auth/token", handleToken],
  ["POST /api/auth/logout", handleLogout],
]);

/** Routes an API request to its handler. Anything else is not found: Netlify serves the site itself. */
export async function route(ctx: Context): Promise<Response> {
  const { pathname } = new URL(ctx.request.url);
  const handler = ROUTES.get(`${ctx.request.method} ${pathname}`);
  return handler ? handler(ctx) : failure("not_found", 404);
}
