import type { AccountState } from "./accountModel";

export type SetupStep = 1 | 2 | 3 | 4;
export type CurrentStep = SetupStep | "done";
export type StepStatus = "done" | "current" | "upcoming";

const CURRENT_STEP: Record<AccountState["status"], CurrentStep> = {
  loading: 2,
  error: 2,
  "signed-out": 2,
  "needs-install": 3,
  "choose-repo": 4,
  ready: "done",
};

/** The furthest step of the GitHub setup guide that the account shows the user has reached. */
export const setupStep = (state: AccountState): CurrentStep => CURRENT_STEP[state.status];

/** How one step of the guide should look. */
export function stepStatus(step: SetupStep, current: CurrentStep): StepStatus {
  if (current === "done") return "done";
  // Creating the repository cannot be detected, so it stays open alongside signing in.
  if (step === current || (step === 1 && current === 2)) return "current";
  return step < current ? "done" : "upcoming";
}
