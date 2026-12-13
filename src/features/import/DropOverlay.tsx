import { Upload } from "lucide-react";

/** Covers the page while a file is held over it, to show that dropping imports it. It ignores the pointer, so the drop still lands. */
export function DropOverlay() {
  return (
    <div className="drop-overlay" aria-hidden="true">
      <div className="drop-overlay-box">
        <Upload size={26} strokeWidth={1.5} />
        <p>Drop to import</p>
      </div>
    </div>
  );
}
