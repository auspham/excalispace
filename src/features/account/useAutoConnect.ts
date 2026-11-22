import { useEffect, useRef } from "react";
import type { AccessibleRepo } from "../../cloud/repoList";
import { type AccountState, autoConnectTarget } from "./accountModel";

/**
 * Connects the only available repo as soon as it appears, so the user is not asked to choose
 * between one thing. It tries once per time the choice screen would appear: if the repo is refused, the
 * screen shows why.
 */
export function useAutoConnect(
  state: AccountState,
  connect: (repo: AccessibleRepo) => Promise<string | null>,
  show: (state: AccountState) => void,
): void {
  const tried = useRef(false);

  useEffect(() => {
    if (state.status !== "choose-repo") {
      tried.current = false;
      return;
    }
    if (tried.current) return;
    const target = autoConnectTarget(state.repos);
    if (!target) return;
    tried.current = true;
    void connect(target).then((problem) => {
      if (problem) show({ ...state, notice: problem });
    });
  }, [state, connect, show]);
}
