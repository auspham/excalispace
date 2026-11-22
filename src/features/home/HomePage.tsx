import { Clock, FilePlus2, FolderPlus, Search, Star, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { sortDrawings } from "../../domain/drawing";
import { childFolders, pathTo } from "../../domain/folderTree";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { DrawingCard } from "../library/DrawingCard";
import { FolderCard } from "../library/FolderCard";
import { useLibrary } from "../library/LibraryContext";
import { useImportPicker } from "../library/useImportPicker";

/** How many recent drawings the home page shows. */
const RECENT_LIMIT = 8;

/** Time-of-day greeting for the home page heading. */
const greeting = (hour: number): string =>
  hour < 5
    ? "Working late"
    : hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";

/**
 * The landing page: a search over drawings and folders, then favorites, recent drawings and top
 * level
 * folders. Search also matches the folder a drawing lives in.
 */
export function HomePage() {
  const { drawings, folders, createDrawing, createFolder } = useLibrary();
  const importer = useImportPicker();
  const [query, setQuery] = useState("");

  const recent = useMemo(
    () => [...(drawings ?? [])].sort((a, b) => b.updatedAt - a.updatedAt),
    [drawings],
  );
  const needle = query.trim().toLowerCase();
  const drawingMatches = useMemo(
    () =>
      recent.filter((meta) => {
        const location = pathTo(folders, meta.folderId)
          .map((folder) => folder.name)
          .join(" ");
        return `${meta.name} ${location}`.toLowerCase().includes(needle);
      }),
    [recent, folders, needle],
  );
  const folderMatches = useMemo(
    () => folders.filter((folder) => folder.name.toLowerCase().includes(needle)),
    [folders, needle],
  );
  const favorites = useMemo(
    () =>
      sortDrawings(
        (drawings ?? []).filter((meta) => meta.favorite),
        "name",
      ),
    [drawings],
  );
  const isEmpty = drawings !== null && drawings.length === 0 && folders.length === 0;

  return (
    <div className="page">
      <div className="page-bar">
        <SidebarToggle onlyWhenClosed />
      </div>
      <div className="page-content">
        <header className="hero">
          <h1 className="hero-title">{greeting(new Date().getHours())}</h1>
          <p className="hero-subtitle">
            {isEmpty ? "Start your first drawing." : "Pick up where you left off."}
          </p>
          <label className="search">
            <Search size={17} strokeWidth={1.75} />
            <input
              type="search"
              placeholder="Search drawings and folders"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="hero-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => void createDrawing(null)}
            >
              <FilePlus2 size={16} strokeWidth={1.75} /> New drawing
            </button>
            <button type="button" className="button" onClick={() => void createFolder(null)}>
              <FolderPlus size={16} strokeWidth={1.75} /> New folder
            </button>
            <button type="button" className="button" onClick={importer.open}>
              <Upload size={16} strokeWidth={1.75} /> Import
            </button>
            {importer.input}
          </div>
        </header>

        {needle ? (
          <>
            {folderMatches.length > 0 && (
              <section className="section">
                <h2 className="section-title">Folders</h2>
                <div className="grid folders">
                  {folderMatches.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} />
                  ))}
                </div>
              </section>
            )}
            <section className="section">
              <h2 className="section-title">Drawings</h2>
              {drawingMatches.length === 0 ? (
                <p className="muted">No drawings match "{query}".</p>
              ) : (
                <div className="grid">
                  {drawingMatches.map((meta) => (
                    <DrawingCard key={meta.id} meta={meta} showLocation />
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            {favorites.length > 0 && (
              <section className="section">
                <h2 className="section-title">
                  <Star size={14} strokeWidth={1.75} /> Favorites
                </h2>
                <div className="grid">
                  {favorites.map((meta) => (
                    <DrawingCard key={meta.id} meta={meta} showLocation />
                  ))}
                </div>
              </section>
            )}
            {recent.length > 0 && (
              <section className="section">
                <h2 className="section-title">
                  <Clock size={14} strokeWidth={1.75} /> Recent
                </h2>
                <div className="grid">
                  {recent.slice(0, RECENT_LIMIT).map((meta) => (
                    <DrawingCard key={meta.id} meta={meta} showLocation />
                  ))}
                </div>
              </section>
            )}
            {childFolders(folders, null).length > 0 && (
              <section className="section">
                <h2 className="section-title">Folders</h2>
                <div className="grid folders">
                  {childFolders(folders, null).map((folder) => (
                    <FolderCard key={folder.id} folder={folder} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
