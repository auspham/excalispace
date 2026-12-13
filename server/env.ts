/** The secrets the server is configured with, read from environment variables (Netlify's site settings, or `.env` locally). */
export interface ServerEnv {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** The app's name in its GitHub address, `github.com/apps/<slug>`. Public, and used to link to the install page. */
  GITHUB_APP_SLUG: string;
  /** Any long random string. Cookies are encrypted with a key derived from it. */
  SESSION_SECRET: string;
}

/** What a route handler needs. `fetch` and `now` are passed in so tests can replace them. */
export interface Context {
  request: Request;
  env: ServerEnv;
  fetch: typeof fetch;
  now: () => number;
}
