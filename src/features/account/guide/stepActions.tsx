import { ExternalLink, LogIn } from "lucide-react";
import { startSignIn } from "../../../cloud/authClient";
import { classNames } from "../../../shared/classNames";
import { useAccount } from "../AccountContext";
import type { StepStatus } from "../setupStep";

const NEW_REPO_URL = "https://github.com/new?name=excalispace-drawings&visibility=private";

export interface StepActionProps {
  status: StepStatus;
  onClose: () => void;
}

const buttonClass = (status: StepStatus): string =>
  classNames("button", status === "current" && "primary");

/** Stays available after its step is done, because a repository may still be missing. */
export function CreateRepoAction({ status }: StepActionProps) {
  return (
    <a className={buttonClass(status)} href={NEW_REPO_URL} target="_blank" rel="noreferrer">
      <ExternalLink size={15} strokeWidth={1.75} /> Create on GitHub
    </a>
  );
}

export function SignInAction({ status }: StepActionProps) {
  if (status !== "current") return null;
  return (
    <button type="button" className={buttonClass(status)} onClick={startSignIn}>
      <LogIn size={15} strokeWidth={1.75} /> Sign in with GitHub
    </button>
  );
}

export function InstallAction({ status }: StepActionProps) {
  const { appSlug } = useAccount();
  if (!appSlug || status === "upcoming") return null;
  return (
    <a
      className={buttonClass(status)}
      href={`https://github.com/apps/${appSlug}/installations/new`}
      target="_blank"
      rel="noreferrer"
    >
      <ExternalLink size={15} strokeWidth={1.75} /> Install on GitHub
    </a>
  );
}

/** The repository list is in the settings underneath, so picking just closes the guide. */
export function PickRepoAction({ status, onClose }: StepActionProps) {
  if (status !== "current") return null;
  return (
    <button type="button" className={buttonClass(status)} onClick={onClose}>
      Pick it now
    </button>
  );
}
