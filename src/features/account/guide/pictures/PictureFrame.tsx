import type { ReactNode } from "react";

/** The shared card that each step's sketch is drawn on. */
export function PictureFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="guide-picture" viewBox="0 0 200 110" role="img" aria-label={label}>
      <rect className="pic-card" x="0.5" y="0.5" width="199" height="109" rx="10" />
      {children}
    </svg>
  );
}
