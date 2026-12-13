import { describe, expect, it } from "vitest";
import type { AccountState } from "../src/features/account/accountModel";
import { type SetupStep, setupStep, stepStatus } from "../src/features/account/setupStep";

const STEPS: readonly SetupStep[] = [1, 2, 3, 4];
const statuses = (state: AccountState) => STEPS.map((step) => stepStatus(step, setupStep(state)));

describe("the GitHub setup guide", () => {
  it("offers creating the repository and signing in together while signed out", () => {
    expect(statuses({ status: "signed-out" })).toEqual([
      "current",
      "current",
      "upcoming",
      "upcoming",
    ]);
  });

  it("treats an account that is loading or failed to load as not signed in yet", () => {
    expect(setupStep({ status: "loading" })).toBe(2);
    expect(setupStep({ status: "error", message: "x" })).toBe(2);
  });

  it("moves on to installing the app once signed in", () => {
    expect(statuses({ status: "needs-install", login: "me" })).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
    ]);
  });

  it("asks for the repository once the app is installed", () => {
    expect(statuses({ status: "choose-repo", login: "me", repos: [] })).toEqual([
      "done",
      "done",
      "done",
      "current",
    ]);
  });

  it("marks every step done once a repository is connected", () => {
    const repo = { owner: "me", name: "drawings" };
    expect(setupStep({ status: "ready", login: "me", repo })).toBe("done");
    expect(statuses({ status: "ready", login: "me", repo })).toEqual([
      "done",
      "done",
      "done",
      "done",
    ]);
  });
});
