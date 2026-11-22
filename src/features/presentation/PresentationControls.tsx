import { ChevronLeft, ChevronRight, Crosshair, X } from "lucide-react";
import type { ReactNode } from "react";
import { classNames } from "../../shared/classNames";
import type { Presentation } from "./usePresentation";
import { useIdleVisibility } from "./useIdleVisibility";

/** How long the controls stay visible without activity. */
const HIDE_AFTER_MS = 2500;

interface ControlButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  title?: string;
  children: ReactNode;
}

/** A round button on the control bar. */
function ControlButton({ label, onClick, disabled, pressed, title, children }: ControlButtonProps) {
  return (
    <button
      type="button"
      className={classNames("present-button", pressed && "on")}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={label}
      title={title}
    >
      {children}
    </button>
  );
}

/**
 * The floating bar for moving between slides and toggling the laser. It fades out when idle so
 * slides stay clean, and returns on mouse or key activity.
 */
export function PresentationControls({ presentation }: { presentation: Presentation }) {
  const { index, count, hasFrames, laser, next, prev, stop, toggleLaser } = presentation;
  const visible = useIdleVisibility(HIDE_AFTER_MS);

  return (
    <div
      className={classNames("present-controls", visible && "visible")}
      role="toolbar"
      aria-label="Presentation"
    >
      <ControlButton label="Previous slide" onClick={prev} disabled={index === 0}>
        <ChevronLeft size={18} />
      </ControlButton>
      <span className="present-counter" aria-live="polite">
        {hasFrames ? `${index + 1} / ${count}` : "Overview"}
      </span>
      <ControlButton label="Next slide" onClick={next} disabled={index >= count - 1}>
        <ChevronRight size={18} />
      </ControlButton>
      <span className="present-divider" />
      <ControlButton
        label="Laser pointer"
        onClick={toggleLaser}
        pressed={laser}
        title="Laser pointer (L)"
      >
        <Crosshair size={17} />
      </ControlButton>
      <ControlButton label="Exit presentation" onClick={stop} title="Exit (Esc)">
        <X size={17} />
      </ControlButton>
    </div>
  );
}
