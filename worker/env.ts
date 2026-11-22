/** The secrets and bindings the Worker is configured with. Secrets come from `wrangler secret put` or `.dev.vars` on Cloudflare, and from environment variables on Netlify. */
export interface WorkerEnv {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** The app's name in its GitHub address, `github.com/apps/<slug>`. Public, and used to link to the install page. */
  GITHUB_APP_SLUG: string;
  /** Any long random string. Cookies are encrypted with a key derived from it. */
  SESSION_SECRET: string;
  /**
   * The static site, for every path that is not an API route. Cloudflare provides it. Netlify
   * serves static files itself, so there it is absent.
   */
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

/** What a route handler needs. `fetch` and `now` are passed in so tests can replace them. */
export interface Context {
  request: Request;
  env: WorkerEnv;
  fetch: typeof fetch;
  now: () => number;
}
