import { FavoritesSection } from "./FavoritesSection";
import { LibrarySection } from "./LibrarySection";
import { SidebarFooter } from "./SidebarFooter";
import { SidebarHeader } from "./SidebarHeader";
import { SidebarNav } from "./SidebarNav";
import { TreeStateContext } from "../tree/treeState";
import { useSidebarTree } from "./useSidebarTree";

/**
 * The left navigation: Home, Recently deleted, Favorites and the folder tree. The folders leading to
 * the open drawing or folder are always shown expanded, in addition to the ones the user opened, so
 * what you are looking at is never hidden.
 */
export function Sidebar() {
  const tree = useSidebarTree();

  return (
    <TreeStateContext.Provider value={tree}>
      <aside className="sidebar">
        <SidebarHeader />
        <SidebarNav />
        <FavoritesSection />
        <LibrarySection />
        <SidebarFooter />
      </aside>
    </TreeStateContext.Provider>
  );
}
