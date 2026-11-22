import { useEffect, useRef } from "react";
import type { AccessibleRepo } from "../../cloud/repoList";
import { type AccountState, autoConnectTarget } from "./accountModel";

/**
 * Connects the only available repo as soon as it appears, so the user is not asked to choose
 * between one thing. It tries once: if the repo is refused, the choice screen shows why. When
 * `declined` is true the user has deliberately left a repo, so nothing is connected behind their
 * back.
 */
export function useAutoConnect(
  state: AccountState,
  declined: boolean,
  connect: (repo: AccessibleRepo) => Promise<string | null>,
  show: (state: AccountState) => void,
): void {
  const tried = useRef(false);

  useEffect(() => {
    if (declined) tried.current = false;
    if (declined || tried.current || state.status !== "choose-repo") return;
    const target = autoConnectTarget(state.repos);
    if (!target) return;
    tried.current = true;
    void connect(target).then((problem) => {
      if (problem) show({ ...state, notice: problem });
    });
  }, [state, declined, connect, show]);
}
