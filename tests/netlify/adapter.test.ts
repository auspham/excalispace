// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleNetlify, serverEnvFrom } from "../../server/netlifyAdapter";

const ORIGIN = "https://excalidraw.auspham.dev";
const vars: Record<string, string> = {
  GITHUB_CLIENT_ID: "client-id",
  GITHUB_CLIENT_SECRET: "client-secret",
  GITHUB_APP_SLUG: "excalispace",
  SESSION_SECRET: "a-long-random-test-secret",
};
const read = (name: string) => vars[name];
const without =
  (...names: string[]) =>
  (name: string) =>
    names.includes(name) ? undefined : vars[name];

afterEach(() => vi.restoreAllMocks());

describe("reading the settings from the environment", () => {
  it("takes the four variables the Worker needs", () => {
    expect(serverEnvFrom(read)).toEqual(vars);
  });

  it("treats a missing public or GitHub variable as empty, so each route can say what is wrong", () => {
    const env = serverEnvFrom(without("GITHUB_CLIENT_ID", "GITHUB_APP_SLUG"));
    expect(env).toMatchObject({
      GITHUB_CLIENT_ID: "",
      GITHUB_APP_SLUG: "",
      SESSION_SECRET: vars.SESSION_SECRET,
    });
  });

  it("refuses to run without a session secret, because cookies would be encrypted with nothing", () => {
    expect(serverEnvFrom(without("SESSION_SECRET"))).toBeNull();
    expect(serverEnvFrom((name) => (name === "SESSION_SECRET" ? "" : vars[name]))).toBeNull();
  });

  it("has no static files of its own, since Netlify serves those", () => {
    expect(serverEnvFrom(read)).not.toHaveProperty("ASSETS");
  });
});

describe("answering requests as a function", () => {
  it("serves the same routes as the Cloudflare Worker", async () => {
    const response = await handleNetlify(new Request(`${ORIGIN}/api/config`), read);
    expect(await response.json()).toEqual({ appSlug: "excalispace" });
  });

  it("starts sign in with the configured client, and returns to this origin afterwards", async () => {
    const response = await handleNetlify(new Request(`${ORIGIN}/api/auth/login`), read);
    const location = new URL(response.headers.get("Location") ?? "");
    expect(location.searchParams.get("client_id")).toBe("client-id");
    expect(location.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback`);
    expect(response.headers.get("Set-Cookie")).toContain("Path=/api/auth");
  });

  it("sends the user back with a reason when the client id was never set", async () => {
    const response = await handleNetlify(
      new Request(`${ORIGIN}/api/auth/login`),
      without("GITHUB_CLIENT_ID"),
    );
    expect(response.headers.get("Location")).toBe("/?auth-error=not_configured");
  });

  it("refuses a cross-site request to the token route", async () => {
    const request = new Request(`${ORIGIN}/api/auth/token`, {
      method: "POST",
      headers: { Origin: "https://evil.test" },
    });
    expect((await handleNetlify(request, read)).status).toBe(403);
  });

  it("answers an unknown API path with a JSON 404", async () => {
    const response = await handleNetlify(new Request(`${ORIGIN}/api/nope`), read);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ code: "not_found" });
  });

  it("answers any other path with 404, since the function does not serve the site", async () => {
    const response = await handleNetlify(new Request(`${ORIGIN}/d/123`), read);
    expect(response.status).toBe(404);
  });

  it("says it is not configured, and runs no route, when the session secret is missing", async () => {
    const response = await handleNetlify(
      new Request(`${ORIGIN}/api/config`),
      without("SESSION_SECRET"),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: "not_configured" });
  });
});

describe("the function file", () => {
  it("reads its settings from Netlify's environment and takes every path under /api/", async () => {
    const get = vi.fn((name: string) => vars[name]);
    vi.stubGlobal("Netlify", { env: { get } });
    const { default: handler, config } = await import("../../netlify/functions/api");
    expect(config).toEqual({ path: "/api/*" });
    const response = await handler(new Request(`${ORIGIN}/api/config`));
    expect(await response.json()).toEqual({ appSlug: "excalispace" });
    expect(get).toHaveBeenCalledWith("SESSION_SECRET");
    vi.unstubAllGlobals();
  });
});
