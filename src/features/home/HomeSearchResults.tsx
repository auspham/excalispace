import { useLibrary } from "../library/LibraryContext";
import { DrawingsSection, FoldersSection } from "../library/Sections";
import { matchingDrawings, matchingFolders, recentDrawings } from "./homeSearch";

/** The folders and drawings that match a search, most recently edited drawings first. */
export function HomeSearchResults({ query }: { query: string }) {
  const { drawings, folders } = useLibrary();
  const needle = query.trim().toLowerCase();
  const matches = matchingDrawings(recentDrawings(drawings ?? []), folders, needle);

  return (
    <>
      <FoldersSection folders={matchingFolders(folders, needle)} />
      <DrawingsSection
        title="Drawings"
        drawings={matches}
        showLocation
        emptyMessage={<p className="muted">No drawings match "{query}".</p>}
      />
    </>
  );
}
