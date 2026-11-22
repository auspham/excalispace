import { handleNetlify } from "../../worker/netlifyAdapter";

/** Netlify's runtime global. It reads the site's environment variables. */
declare const Netlify: { env: { get(name: string): string | undefined } };

/** The API, as a Netlify function: every request under `/api/` goes through the same routes as the Cloudflare Worker. */
export default (request: Request): Promise<Response> =>
  handleNetlify(request, (name) => Netlify.env.get(name));

export const config = { path: "/api/*" };
