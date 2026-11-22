import { MoreHorizontal } from "lucide-react";
import type { MouseEvent } from "react";

interface MoreButtonProps {
  label: string;
  className: string;
  onOpen: (event: MouseEvent<HTMLElement>) => void;
  size?: number;
}

/** The three-dot button that opens an item's menu. */
export function MoreButton({ label, className, onOpen, size = 16 }: MoreButtonProps) {
  return (
    <button type="button" className={className} aria-label={label} onClick={onOpen}>
      <MoreHorizontal size={size} />
    </button>
  );
}
