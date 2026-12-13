import type { Context } from "./env";
import { json } from "./http";

/** Public settings the page needs: which GitHub App to link to for installing. */
export async function handleConfig({ env }: Context): Promise<Response> {
  return json({ appSlug: env.GITHUB_APP_SLUG ?? "" });
}
