import { z } from "zod";
import type { Context } from "../env";

const TOKEN_URL = "https://github.com/login/oauth/access_token";
const USER_URL = "https://api.github.com/user";
/** GitHub rejects API requests that carry no User-Agent, and Workers do not send one by default. */
const USER_AGENT = "excalispace";

/** Tokens from GitHub, with their expiry as times rather than lifetimes. */
export interface TokenSet {
  accessToken: string;
  accessExpiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
}

/** GitHub answers 200 even on failure, with an `error` field, so a failure is told apart by shape. */
export class OAuthError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const tokenResponseSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string(),
  refresh_token_expires_in: z.number(),
});
const errorResponseSchema = z.object({ error: z.string() });
const userSchema = z.object({ login: z.string() });

/** Sends a request to GitHub's token endpoint and returns the tokens, or throws `OAuthError`. */
async function requestTokens(ctx: Context, params: Record<string, string>): Promise<TokenSet> {
  const response = await ctx.fetch(TOKEN_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: ctx.env.GITHUB_CLIENT_ID,
      client_secret: ctx.env.GITHUB_CLIENT_SECRET,
      ...params,
    }),
  });
  const body: unknown = await response.json().catch(() => null);
  const parsed = tokenResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new OAuthError(errorResponseSchema.safeParse(body).data?.error ?? "bad_response");
  }
  const now = ctx.now();
  return {
    accessToken: parsed.data.access_token,
    accessExpiresAt: now + parsed.data.expires_in * 1000,
    refreshToken: parsed.data.refresh_token,
    refreshExpiresAt: now + parsed.data.refresh_token_expires_in * 1000,
  };
}

/** Trades the code from the sign-in redirect for tokens. The verifier proves we started the sign-in. */
export const exchangeCode = (ctx: Context, code: string, verifier: string, redirectUri: string) =>
  requestTokens(ctx, { code, code_verifier: verifier, redirect_uri: redirectUri });

/** Trades a refresh token for new tokens. GitHub refresh tokens work once, so keep the new one. */
export const refreshTokens = (ctx: Context, refreshToken: string) =>
  requestTokens(ctx, { grant_type: "refresh_token", refresh_token: refreshToken });

/** The GitHub username the access token belongs to. */
export async function fetchLogin(ctx: Context, accessToken: string): Promise<string> {
  const response = await ctx.fetch(USER_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": USER_AGENT,
    },
  });
  const user = userSchema.safeParse(await response.json().catch(() => null));
  if (!user.success) throw new OAuthError("bad_user");
  return user.data.login;
}
