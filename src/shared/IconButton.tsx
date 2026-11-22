import type { MouseEventHandler, ReactNode } from "react";
import { classNames } from "./classNames";

interface IconButtonProps {
  label: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
  small?: boolean;
  children: ReactNode;
}

/** A square button that shows only an icon. The label is its tooltip and its accessible name. */
export function IconButton({ label, onClick, small = false, children }: IconButtonProps) {
  return (
    <button
      type="button"
      className={classNames("icon-button", small && "small")}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
