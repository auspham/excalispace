import { z } from "zod";
import type { GitHubClient } from "./GitHubClient";

const profileSchema = z.object({ name: z.string().nullable(), login: z.string() });

/** The first word of a profile name, or the username when the profile has no name. */
export const firstNameOf = (name: string | null, login: string): string =>
  name?.trim().split(/\s+/)[0] || login;

/** What to call the signed in user: their first name on GitHub, or their username. */
export async function fetchFirstName(client: GitHubClient): Promise<string> {
  const profile = await client.json("/user", profileSchema);
  return firstNameOf(profile.name, profile.login);
}
