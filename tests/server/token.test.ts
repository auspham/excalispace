// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { handleLogout } from "../../server/auth/logout";
import { handleToken } from "../../server/auth/token";
import { route } from "../../server/index";
import { open } from "../../server/session/cookieCrypto";
import {
  NOW,
  ORIGIN,
  contextFor,
  cookieHeader,
  env,
  githubTokens,
  type FetchStub,
  requestWithSession,
  sessionOf,
} from "./helpers";

const post = (session: ReturnType<typeof sessionOf>, headers: Record<string, string> = {}) =>
  requestWithSession("/api/auth/token", session, { method: "POST", headers });

describe("token route", () => {
  it("returns the current token without calling GitHub while it has time left", async () => {
    const github = vi.fn();
    const response = await handleToken(contextFor(await post(sessionOf()), github));
    expect(await response.json()).toEqual({
      accessToken: "access-1",
      expiresAt: NOW + 3_600_000,
      login: "octocat",
    });
    expect(github).not.toHaveBeenCalled();
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("refreshes a token close to expiry once and stores the new tokens, since refresh tokens work only once", async () => {
    const github = vi.fn<FetchStub>(() => githubTokens());
    const response = await handleToken(
      contextFor(await post(sessionOf({ accessExpiresAt: NOW + 60_000 })), github),
    );
    expect(github).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(github.mock.calls[0]?.[1]?.body))).toMatchObject({
      grant_type: "refresh_token",
      refresh_token: "refresh-1",
    });
    expect((await response.json()).accessToken).toBe("access-2");
    const stored = JSON.parse(
      (await open(
        env.SESSION_SECRET,
        cookieHeader(response.headers.get("Set-Cookie") ?? "").split("=")[1] ?? "",
      )) ?? "{}",
    );
    expect(stored).toMatchObject({
      accessToken: "access-2",
      refreshToken: "refresh-2",
      login: "octocat",
    });
  });

  it("clears the session when GitHub refuses the refresh token", async () => {
    const refused = () => new Response('{"error":"bad_refresh_token"}');
    const response = await handleToken(
      contextFor(await post(sessionOf({ accessExpiresAt: NOW - 1 })), refused),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "bad_refresh_token" });
    expect(response.headers.get("Set-Cookie")).toContain("Max-Age=0");
  });

  it("signs the user out when the refresh token itself has expired, without calling GitHub", async () => {
    const github = vi.fn();
    const expired = sessionOf({ accessExpiresAt: NOW - 1, refreshExpiresAt: NOW - 1 });
    const response = await handleToken(contextFor(await post(expired), github));
    expect(response.status).toBe(401);
    expect(github).not.toHaveBeenCalled();
  });

  it("answers signed out when there is no session", async () => {
    const request = new Request(`${ORIGIN}/api/auth/token`, {
      method: "POST",
      headers: { Origin: ORIGIN },
    });
    const response = await handleToken(contextFor(request));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "signed_out" });
  });

  it("refuses a request from another site", async () => {
    const response = await handleToken(
      contextFor(await post(sessionOf(), { Origin: "https://evil.test" })),
    );
    expect(response.status).toBe(403);
  });
});

describe("logout and routing", () => {
  it("removes both cookies", async () => {
    const request = new Request(`${ORIGIN}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: ORIGIN },
    });
    const response = await handleLogout(contextFor(request));
    expect(response.headers.getSetCookie().every((cookie) => cookie.includes("Max-Age=0"))).toBe(
      true,
    );
  });

  it("refuses to sign out from another site", async () => {
    const request = new Request(`${ORIGIN}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://evil.test" },
    });
    expect((await handleLogout(contextFor(request))).status).toBe(403);
  });

  it("answers unknown API paths with a JSON 404 and serves other paths from the site", async () => {
    const missing = await route(contextFor(new Request(`${ORIGIN}/api/nope`)));
    expect(missing.status).toBe(404);
    expect(
      await route(contextFor(new Request(`${ORIGIN}/d/123`))).then((response) => response.text()),
    ).toBe("asset");
  });

  it("tells the page which GitHub App to link to", async () => {
    const response = await route(contextFor(new Request(`${ORIGIN}/api/config`)));
    expect(await response.json()).toEqual({ appSlug: "excalispace-app" });
  });

  it("only accepts the right method for a route", async () => {
    expect((await route(contextFor(new Request(`${ORIGIN}/api/auth/token`)))).status).toBe(404);
  });
});
