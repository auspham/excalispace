// @vitest-environment node
import { describe, expect, it } from "vitest";
import { challengeOf } from "../../worker/auth/pkce";
import { handleCallback } from "../../worker/auth/callback";
import { handleLogin } from "../../worker/auth/login";
import { open } from "../../worker/session/cookieCrypto";
import { ORIGIN, contextFor, cookieHeader, env, githubTokens } from "./helpers";

const startSignIn = async () => {
  const response = await handleLogin(contextFor(new Request(`${ORIGIN}/api/auth/login`)));
  const location = new URL(response.headers.get("Location") ?? "");
  return { response, location, cookie: cookieHeader(response.headers.get("Set-Cookie") ?? "") };
};

describe("starting sign in", () => {
  it("sends the user to GitHub with a PKCE challenge and this site as the return address", async () => {
    const { response, location } = await startSignIn();
    expect(response.status).toBe(302);
    expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(location.searchParams.get("client_id")).toBe("client-id");
    expect(location.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback`);
    expect(location.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("keeps the verifier that matches the challenge in an encrypted cookie", async () => {
    const { location, cookie } = await startSignIn();
    const stored = JSON.parse((await open(env.SESSION_SECRET, cookie.split("=")[1] ?? "")) ?? "{}");
    expect(await challengeOf(stored.verifier)).toBe(location.searchParams.get("code_challenge"));
    expect(stored.state).toBe(location.searchParams.get("state"));
  });
});

describe("starting sign in without configuration", () => {
  it("returns to the app with a reason instead of sending the user to a broken GitHub page", async () => {
    const request = new Request(`${ORIGIN}/api/auth/login`);
    const ctx = { ...contextFor(request), env: { ...env, GITHUB_CLIENT_ID: "" } };
    const response = await handleLogin(ctx);
    expect(response.headers.get("Location")).toBe("/?auth-error=not_configured");
  });
});

describe("finishing sign in", () => {
  const finish = async (query: (state: string) => string, github = () => githubTokens()) => {
    const { location, cookie } = await startSignIn();
    const state = location.searchParams.get("state") ?? "";
    const request = new Request(`${ORIGIN}/api/auth/callback?${query(state)}`, {
      headers: { Cookie: cookie },
    });
    const stub = (url: string) =>
      url.endsWith("/user") ? new Response('{"login":"octocat"}') : github();
    return handleCallback(contextFor(request, stub));
  };

  it("stores the session and returns to the app", async () => {
    const response = await finish((state) => `code=abc&state=${state}`);
    expect(response.headers.get("Location")).toBe("/?signed-in=1");
    const cookies = response.headers.getSetCookie();
    expect(
      cookies.some((cookie) => cookie.startsWith("session=") && !cookie.includes("Max-Age=0")),
    ).toBe(true);
    expect(
      cookies.some((cookie) => cookie.startsWith("oauth=") && cookie.includes("Max-Age=0")),
    ).toBe(true);
  });

  it("refuses a state that does not match, so a forged sign in is not accepted", async () => {
    const response = await finish(() => "code=abc&state=forged");
    expect(response.headers.get("Location")).toBe("/?auth-error=invalid_state");
    expect(response.headers.getSetCookie().some((cookie) => cookie.startsWith("session="))).toBe(
      false,
    );
  });

  it("just returns to the app after the user installs the GitHub App", async () => {
    const request = new Request(
      `${ORIGIN}/api/auth/callback?code=abc&installation_id=1&setup_action=install`,
    );
    const response = await handleCallback(contextFor(request));
    expect(response.headers.get("Location")).toBe("/?installed=1");
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it("refuses a callback with no sign in in progress", async () => {
    const request = new Request(`${ORIGIN}/api/auth/callback?code=abc&state=x`);
    const response = await handleCallback(contextFor(request));
    expect(response.headers.get("Location")).toBe("/?auth-error=invalid_state");
  });

  it("passes on GitHub's reason when the code is refused", async () => {
    const refused = () => new Response('{"error":"bad_verification_code"}');
    const response = await finish((state) => `code=abc&state=${state}`, refused);
    expect(response.headers.get("Location")).toBe("/?auth-error=bad_verification_code");
  });
});

describe("looking up the signed in user", () => {
  it("sends a User-Agent, which GitHub's API requires", async () => {
    const { fetchLogin } = await import("../../worker/github/oauthClient");
    let headers: Headers | undefined;
    const stub = (_url: string, init?: RequestInit) => {
      headers = new Headers(init?.headers);
      return new Response('{"login":"octocat"}');
    };
    const request = new Request(`${ORIGIN}/x`);
    expect(await fetchLogin(contextFor(request, stub), "token")).toBe("octocat");
    expect(headers?.get("User-Agent")).toBeTruthy();
    expect(headers?.get("Authorization")).toBe("Bearer token");
  });
});
