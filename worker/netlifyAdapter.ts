import { z } from "zod";
import type { WorkerEnv } from "./env";
import { failure } from "./http";
import { route } from "./index";

/** Reads one environment variable. Netlify's runtime provides it, and tests pass their own. */
export type EnvReader = (name: string) => string | undefined;

/** A variable that is not set counts as empty, which each route then reports in its own way. */
const text = z.string().default("");

const envSchema = z.object({
  GITHUB_CLIENT_ID: text,
  GITHUB_CLIENT_SECRET: text,
  GITHUB_APP_SLUG: text,
  SESSION_SECRET: text,
});

/**
 * The Worker's settings, read from the environment. Null when `SESSION_SECRET` is missing: cookies
 * would then be encrypted with an empty secret, which protects nothing, so nothing may run.
 */
export function workerEnvFrom(read: EnvReader): WorkerEnv | null {
  const env = envSchema.parse({
    GITHUB_CLIENT_ID: read("GITHUB_CLIENT_ID"),
    GITHUB_CLIENT_SECRET: read("GITHUB_CLIENT_SECRET"),
    GITHUB_APP_SLUG: read("GITHUB_APP_SLUG"),
    SESSION_SECRET: read("SESSION_SECRET"),
  });
  return env.SESSION_SECRET ? env : null;
}

/** Answers a request the way the Cloudflare Worker does, for hosts that run it as a function. */
export async function handleNetlify(request: Request, read: EnvReader): Promise<Response> {
  const env = workerEnvFrom(read);
  if (!env) return failure("not_configured", 500);
  return route({ request, env, fetch: (...args) => fetch(...args), now: Date.now });
}
