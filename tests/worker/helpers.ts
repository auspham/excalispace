import type { Context, WorkerEnv } from "../../worker/env";
import { sealedCookie } from "../../worker/session/sealedCookie";
import { SESSION_COOKIE, type Session } from "../../worker/session/session";

export const ORIGIN = "https://excalidraw.test";
export const NOW = 1_800_000_000_000;

export const env: WorkerEnv = {
  GITHUB_CLIENT_ID: "client-id",
  GITHUB_CLIENT_SECRET: "client-secret",
  GITHUB_APP_SLUG: "excalispace-app",
  SESSION_SECRET: "a-long-random-test-secret",
  ASSETS: { fetch: async () => new Response("asset") },
};

export type FetchStub = (url: string, init?: RequestInit) => Response | Promise<Response>;

/** A context whose outgoing requests go to `stub`, and whose clock is fixed. */
export const contextFor = (
  request: Request,
  stub: FetchStub = () => new Response("{}"),
): Context => ({
  request,
  env,
  now: () => NOW,
  fetch: (async (input: RequestInfo | URL, init?: RequestInit) =>
    stub(String(input), init)) as typeof fetch,
});

export const cookieHeader = (setCookie: string): string => setCookie.split(";")[0] ?? "";

export const sessionOf = (overrides: Partial<Session> = {}): Session => ({
  accessToken: "access-1",
  accessExpiresAt: NOW + 60 * 60 * 1000,
  refreshToken: "refresh-1",
  refreshExpiresAt: NOW + 24 * 60 * 60 * 1000,
  login: "octocat",
  ...overrides,
});

export const requestWithSession = async (
  path: string,
  session: Session,
  init: RequestInit = {},
): Promise<Request> => {
  const cookie = cookieHeader(await sealedCookie(env, SESSION_COOKIE, session, 100));
  const headers = { Origin: ORIGIN, Cookie: cookie, ...(init.headers as Record<string, string>) };
  return new Request(`${ORIGIN}${path}`, { ...init, headers });
};

export const githubTokens = (overrides: Record<string, unknown> = {}) =>
  new Response(
    JSON.stringify({
      access_token: "access-2",
      expires_in: 28800,
      refresh_token: "refresh-2",
      refresh_token_expires_in: 15897600,
      ...overrides,
    }),
  );
