import { SignedOutError, type TokenSource } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { listAccessibleRepos } from "../../cloud/repoList";
import { readRepoSelection } from "../../cloud/repoSelection";
import { NetworkError } from "../../sync/RemoteStore";
import { type AccountState, resolveAccount } from "./accountModel";

/** Looks up who is signed in and which repos they shared, and turns that into an account state. Never throws. */
export async function loadAccount(
  tokens: TokenSource,
  client: GitHubClient,
): Promise<AccountState> {
  try {
    const { login } = await tokens.get();
    return resolveAccount(login, await listAccessibleRepos(client), readRepoSelection());
  } catch (error) {
    if (error instanceof SignedOutError) return { status: "signed-out" };
    const offline = error instanceof NetworkError;
    return {
      status: "error",
      message: offline
        ? "You are offline, so GitHub sync is paused."
        : "Could not reach your GitHub account.",
    };
  }
}
