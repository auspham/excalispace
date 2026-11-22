import { ChevronRight, FilePlus2, FolderPlus, Upload } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import type { FolderId } from "../../domain/folder";
import { sortDrawings } from "../../domain/drawing";
import { childFolders, pathTo } from "../../domain/folderTree";
import { useSettings } from "../../shared/settings";
import { InlineRename } from "../../shared/InlineRename";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { DrawingCard } from "../library/DrawingCard";
import { FolderCard } from "../library/FolderCard";
import { useLibrary } from "../library/LibraryContext";
import { useImportPicker } from "../library/useImportPicker";

/**
 * One folder: breadcrumbs, its subfolders and drawings, and actions that create things inside it.
 * Double-click the title to rename.
 */
export function FolderPage() {
  const { folderId } = useParams();
  const library = useLibrary();
  const { settings } = useSettings();
  const id = folderId as FolderId;
  const importer = useImportPicker(id);
  const [renaming, setRenaming] = useState(false);

  const folder = library.folders.find((item) => item.id === id);
  if (library.drawings === null) return <div className="page-message">Loading...</div>;
  if (!folder) {
    return (
      <div className="page-message">
        <p>This folder does not exist.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  const trail = pathTo(library.folders, id);
  const subfolders = childFolders(library.folders, id);
  const drawings = sortDrawings(
    library.drawings.filter((meta) => meta.folderId === id),
    settings.sort,
  );
  const isEmpty = subfolders.length === 0 && drawings.length === 0;

  return (
    <div className="page">
      <div className="page-bar">
        <SidebarToggle onlyWhenClosed />
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          {trail.slice(0, -1).map((ancestor) => (
            <span key={ancestor.id} className="crumb-part">
              <ChevronRight size={13} />
              <Link to={`/f/${ancestor.id}`}>{ancestor.name}</Link>
            </span>
          ))}
        </nav>
      </div>
      <div className="page-content">
        <header className="folder-header">
          {renaming ? (
            <InlineRename
              className="title-rename"
              initial={folder.name}
              onDone={(name) => {
                setRenaming(false);
                if (name) void library.renameFolder(folder.id, name);
              }}
            />
          ) : (
            <h1
              className="folder-title"
              title="Double-click to rename"
              onDoubleClick={() => setRenaming(true)}
            >
              {folder.name}
            </h1>
          )}
          <div className="hero-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => void library.createDrawing(id)}
            >
              <FilePlus2 size={16} strokeWidth={1.75} /> New drawing
            </button>
            <button type="button" className="button" onClick={() => void library.createFolder(id)}>
              <FolderPlus size={16} strokeWidth={1.75} /> New folder
            </button>
            <button type="button" className="button" onClick={importer.open}>
              <Upload size={16} strokeWidth={1.75} /> Import
            </button>
            {importer.input}
          </div>
        </header>

        {isEmpty && (
          <p className="muted empty-note">
            This folder is empty. Drag drawings here, or create a new one.
          </p>
        )}
        {subfolders.length > 0 && (
          <section className="section">
            <h2 className="section-title">Folders</h2>
            <div className="grid folders">
              {subfolders.map((child) => (
                <FolderCard key={child.id} folder={child} />
              ))}
            </div>
          </section>
        )}
        {drawings.length > 0 && (
          <section className="section">
            <h2 className="section-title">Drawings</h2>
            <div className="grid">
              {drawings.map((meta) => (
                <DrawingCard key={meta.id} meta={meta} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
