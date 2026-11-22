import { useState } from "react";
import type { AccessibleRepo } from "../../../cloud/repoList";
import { useAccount } from "../AccountContext";

/** Connects the chosen repository, keeping track of the wait and of why it was refused. */
export function useConnect(chosen: AccessibleRepo | null, notice?: string) {
  const { connect } = useAccount();
  const [problem, setProblem] = useState<string | null>(notice ?? null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!chosen) return;
    setBusy(true);
    setProblem(await connect(chosen));
    setBusy(false);
  };

  return { problem, busy, submit };
}
