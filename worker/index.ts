import { handleCallback } from "./auth/callback";
import { handleLogin } from "./auth/login";
import { handleLogout } from "./auth/logout";
import { handleToken } from "./auth/token";
import { handleConfig } from "./config";
import type { Context, WorkerEnv } from "./env";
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

/**
 * Routes a request: API calls to their handler, and everything else to the static site where this
 * host hands the Worker those requests too. Where it does not, anything but the API is not found.
 */
export async function route(ctx: Context): Promise<Response> {
  const { pathname } = new URL(ctx.request.url);
  if (!pathname.startsWith("/api/")) {
    return ctx.env.ASSETS ? ctx.env.ASSETS.fetch(ctx.request) : failure("not_found", 404);
  }
  const handler = ROUTES.get(`${ctx.request.method} ${pathname}`);
  return handler ? handler(ctx) : failure("not_found", 404);
}

export default {
  fetch: (request: Request, env: WorkerEnv): Promise<Response> =>
    route({ request, env, fetch: (...args) => fetch(...args), now: Date.now }),
};
