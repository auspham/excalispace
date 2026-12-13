import { Check } from "lucide-react";
import type { StepStatus } from "../setupStep";
import type { GuideStep } from "./guideSteps";

const STATUS_LABEL: Record<StepStatus, string> = {
  done: "Done",
  current: "Now",
  upcoming: "Later",
};

interface SetupStepItemProps {
  step: GuideStep;
  status: StepStatus;
  onClose: () => void;
}

/** One numbered step: what to do, its button, and a sketch of what the user will see. */
export function SetupStepItem({ step, status, onClose }: SetupStepItemProps) {
  const { number, title, text, Picture, Action } = step;

  return (
    <li className="guide-step" data-status={status}>
      <span className="guide-number">
        {status === "done" ? <Check size={14} strokeWidth={2.5} /> : number}
      </span>
      <div className="guide-body">
        <h3 className="guide-title">
          {title} <span className="guide-status">{STATUS_LABEL[status]}</span>
        </h3>
        <p className="setting-description">{text}</p>
        <Action status={status} onClose={onClose} />
      </div>
      <Picture />
    </li>
  );
}
