import { SidebarToggle } from "../SidebarToggle";

/** The app name and mark, with the button that hides the sidebar. The mark is the favicon. */
export function SidebarHeader() {
  return (
    <div className="sidebar-header">
      <div className="brand">
        <img className="brand-mark" src="/favicon.svg" alt="" width={24} height={24} />
        <span className="brand-name">Excalispace</span>
      </div>
      <SidebarToggle />
    </div>
  );
}
