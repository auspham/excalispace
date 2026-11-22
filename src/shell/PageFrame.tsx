import type { ReactNode } from "react";
import { SidebarToggle } from "./SidebarToggle";

interface PageFrameProps {
  bar?: ReactNode;
  children: ReactNode;
}

/** The common layout of a page: a top bar (with the sidebar toggle when it is hidden) and content. */
export function PageFrame({ bar, children }: PageFrameProps) {
  return (
    <div className="page">
      <div className="page-bar">
        <SidebarToggle onlyWhenClosed />
        {bar}
      </div>
      <div className="page-content">{children}</div>
    </div>
  );
}
