import { X } from "lucide-react";
import { IconButton } from "../../../shared/IconButton";
import { useModalDialog } from "../../../shared/useModalDialog";
import { useAccount } from "../AccountContext";
import { setupStep, stepStatus } from "../setupStep";
import { GUIDE_STEPS } from "./guideSteps";
import { SetupStepItem } from "./SetupStepItem";

/** The popup that walks through connecting a GitHub repository, ticking off steps as they happen. */
export function SetupGuide({ onClose }: { onClose: () => void }) {
  const { state } = useAccount();
  const ref = useModalDialog(true);
  const close = () => ref.current?.close();
  const current = setupStep(state);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="setup-guide-title"
      onClose={(event) => {
        // React bubbles `close`, which would also close the settings dialog this one sits in.
        event.stopPropagation();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && close()}
    >
      <div className="dialog-panel">
        <header className="dialog-header">
          <h2 id="setup-guide-title">Set up GitHub sync</h2>
          <IconButton label="Close guide" onClick={close}>
            <X size={17} strokeWidth={1.75} />
          </IconButton>
        </header>
        <ol className="guide-steps">
          {GUIDE_STEPS.map((step) => (
            <SetupStepItem
              key={step.number}
              step={step}
              status={stepStatus(step.number, current)}
              onClose={close}
            />
          ))}
        </ol>
      </div>
    </dialog>
  );
}
