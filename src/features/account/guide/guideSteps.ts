import type { ComponentType } from "react";
import type { SetupStep } from "../setupStep";
import { InstallPicture } from "./pictures/InstallPicture";
import { NewRepoPicture } from "./pictures/NewRepoPicture";
import { PickRepoPicture } from "./pictures/PickRepoPicture";
import { SignInPicture } from "./pictures/SignInPicture";
import {
  CreateRepoAction,
  InstallAction,
  PickRepoAction,
  SignInAction,
  type StepActionProps,
} from "./stepActions";

export interface GuideStep {
  number: SetupStep;
  title: string;
  text: string;
  Picture: ComponentType;
  Action: ComponentType<StepActionProps>;
}

export const GUIDE_STEPS: readonly GuideStep[] = [
  {
    number: 1,
    title: "Create a private repository",
    text: 'This is where your drawings will live. The name is filled in for you and "Private" is preselected. Skip this if you already have an empty private one.',
    Picture: NewRepoPicture,
    Action: CreateRepoAction,
  },
  {
    number: 2,
    title: "Sign in with GitHub",
    text: "GitHub asks you to confirm, then brings you back here to continue.",
    Picture: SignInPicture,
    Action: SignInAction,
  },
  {
    number: 3,
    title: "Install the Excalispace app",
    text: 'On GitHub\'s page choose "Only select repositories" and pick the one from step 1. The app can then see nothing else.',
    Picture: InstallPicture,
    Action: InstallAction,
  },
  {
    number: 4,
    title: "Pick the repository here",
    text: "Come back to this tab and choose it. If it is the only one, it is connected for you.",
    Picture: PickRepoPicture,
    Action: PickRepoAction,
  },
];
