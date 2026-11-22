/** The secrets and bindings the Worker is configured with. Secrets come from `wrangler secret put` or `.dev.vars`. */
export interface WorkerEnv {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** Any long random string. Cookies are encrypted with a key derived from it. */
  SESSION_SECRET: string;
  /** The static site, for every path that is not an API route. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** What a route handler needs. `fetch` and `now` are passed in so tests can replace them. */
export interface Context {
  request: Request;
  env: WorkerEnv;
  fetch: typeof fetch;
  now: () => number;
}
