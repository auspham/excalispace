import { SignedOutError, type TokenSource } from "../../cloud/authClient";
import type { GitHubClient } from "../../cloud/GitHubClient";
import { listAccessibleRepos } from "../../cloud/repoList";
import { readRepoSelection } from "../../cloud/repoSelection";
import {
  clearSignedIn,
  hasSignedInHint,
  readLoginHint,
  writeLoginHint,
} from "../../cloud/signInHint";
import { NetworkError } from "../../sync/RemoteStore";
import { type AccountState, offlineAccount, resolveAccount } from "./accountModel";

/**
 * Looks up who is signed in and which repos they shared, and turns that into an account state.
 * A browser that never signed in is not asked at all. Never throws.
 */
export async function loadAccount(
  tokens: TokenSource,
  client: GitHubClient,
): Promise<AccountState> {
  if (!hasSignedInHint()) return { status: "signed-out" };
  try {
    const { login } = await tokens.get();
    writeLoginHint(login);
    return resolveAccount(login, await listAccessibleRepos(client), readRepoSelection());
  } catch (failure) {
    if (failure instanceof SignedOutError) {
      clearSignedIn();
      return { status: "signed-out" };
    }
    const offline = failure instanceof NetworkError;
    const remembered = offline ? offlineAccount(readLoginHint(), readRepoSelection()) : null;
    if (remembered) return remembered;
    return {
      status: "error",
      message: offline
        ? "You are offline, so GitHub sync is paused."
        : "Could not reach your GitHub account.",
    };
  }
}
