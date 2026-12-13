import { Clock, Star } from "lucide-react";
import { favoritesOf } from "../../domain/drawing";
import { childFolders } from "../../domain/folderTree";
import { SyncingPanel } from "../account/SyncingPanel";
import { useFirstSyncPending } from "../account/useFirstSyncPending";
import { useLibrary } from "../library/LibraryContext";
import { DrawingsSection, FoldersSection } from "../library/Sections";
import { recentDrawings } from "./homeSearch";

/** How many recent drawings the home page shows. */
const RECENT_LIMIT = 8;

/** What the home page shows when nothing is being searched: favorites, recent drawings and folders. */
export function HomeOverview() {
  const { drawings, folders } = useLibrary();
  const all = drawings ?? [];
  const syncing = useFirstSyncPending();

  return (
    <>
      {syncing && <SyncingPanel />}
      <DrawingsSection
        title="Favorites"
        icon={<Star size={14} strokeWidth={1.75} />}
        drawings={favoritesOf(all)}
        showLocation
      />
      <DrawingsSection
        title="Recent"
        icon={<Clock size={14} strokeWidth={1.75} />}
        drawings={recentDrawings(all).slice(0, RECENT_LIMIT)}
        showLocation
      />
      <FoldersSection folders={childFolders(folders, null)} />
    </>
  );
}
