import { hasSignedInHint } from "../../cloud/signInHint";
import { isFirstSyncPending } from "./accountModel";
import { useAccount } from "./AccountContext";

/** True until the first sync has finished, so the page can say drawings are on their way instead of looking empty. */
export function useFirstSyncPending(): boolean {
  const { state, syncStatus } = useAccount();
  return isFirstSyncPending(state, syncStatus, hasSignedInHint());
}
