import { ChevronLeft, ChevronRight, Crosshair, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Presentation } from "./usePresentation";

const HIDE_AFTER_MS = 2500;

export function PresentationControls({ presentation }: { presentation: Presentation }) {
  const { index, count, hasFrames, laser, next, prev, stop, toggleLaser } = presentation;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let timer = setTimeout(() => setVisible(false), HIDE_AFTER_MS);
    const wake = () => {
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), HIDE_AFTER_MS);
    };
    window.addEventListener("mousemove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake, { capture: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake, { capture: true });
    };
  }, []);

  return (
    <div
      className={`present-controls${visible ? " visible" : ""}`}
      role="toolbar"
      aria-label="Presentation"
    >
      <button
        type="button"
        className="present-button"
        onClick={prev}
        disabled={index === 0}
        aria-label="Previous slide"
      >
        <ChevronLeft size={18} />
      </button>
      <span className="present-counter" aria-live="polite">
        {hasFrames ? `${index + 1} / ${count}` : "Overview"}
      </span>
      <button
        type="button"
        className="present-button"
        onClick={next}
        disabled={index >= count - 1}
        aria-label="Next slide"
      >
        <ChevronRight size={18} />
      </button>
      <span className="present-divider" />
      <button
        type="button"
        className={`present-button${laser ? " on" : ""}`}
        onClick={toggleLaser}
        aria-pressed={laser}
        aria-label="Laser pointer"
        title="Laser pointer (L)"
      >
        <Crosshair size={17} />
      </button>
      <button
        type="button"
        className="present-button"
        onClick={stop}
        aria-label="Exit presentation"
        title="Exit (Esc)"
      >
        <X size={17} />
      </button>
    </div>
  );
}
