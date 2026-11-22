import { Link, useParams } from "react-router";
import type { FolderMeta } from "../../domain/folder";
import { useSettings } from "../../shared/settings";
import { PageFrame } from "../../shell/PageFrame";
import { SyncingPanel } from "../account/SyncingPanel";
import { useFirstSyncPending } from "../account/useFirstSyncPending";
import { CreateActions } from "../library/CreateActions";
import { useLibrary } from "../library/LibraryContext";
import { DrawingsSection, FoldersSection } from "../library/Sections";
import { FolderBreadcrumbs } from "./FolderBreadcrumbs";
import { FolderTitle } from "./FolderTitle";
import { folderContents } from "./folderContents";

/** A folder that is known to exist: its heading, create buttons and contents. */
function FolderView({ folder }: { folder: FolderMeta }) {
  const { folders, drawings } = useLibrary();
  const { settings } = useSettings();
  const syncing = useFirstSyncPending();
  const contents = folderContents(folders, drawings ?? [], folder.id, settings.sort);
  const isEmpty = contents.subfolders.length === 0 && contents.drawings.length === 0;

  return (
    <PageFrame bar={<FolderBreadcrumbs folders={folders} folderId={folder.id} />}>
      <header className="folder-header">
        <FolderTitle folder={folder} />
        <CreateActions folderId={folder.id} />
      </header>
      {syncing && <SyncingPanel />}
      {isEmpty && !syncing && (
        <p className="muted empty-note">
          This folder is empty. Drag drawings here, or create a new one.
        </p>
      )}
      <FoldersSection folders={contents.subfolders} />
      <DrawingsSection title="Drawings" drawings={contents.drawings} />
    </PageFrame>
  );
}

/**
 * One folder: breadcrumbs, its subfolders and drawings, and actions that create things inside it.
 * Double-click the title to rename.
 */
export function FolderPage() {
  const { folderId } = useParams();
  const { folders, drawings } = useLibrary();
  if (drawings === null) return <div className="page-message">Loading...</div>;

  const folder = folders.find((item) => item.id === folderId);
  if (folder) return <FolderView folder={folder} />;
  return (
    <div className="page-message">
      <p>This folder does not exist.</p>
      <Link to="/">Back to home</Link>
    </div>
  );
}
