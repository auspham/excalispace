import { useMemo, useRef, useState } from "react";
import { ClockIcon, ImportIcon, NewDrawingIcon, SearchIcon } from "../../shell/icons";
import { SidebarToggle } from "../../shell/SidebarToggle";
import { useDrawings } from "../drawings/DrawingsContext";
import { RecentCard } from "./RecentCard";

const RECENT_LIMIT = 12;

export function HomePage() {
  const { drawings, createDrawing, importFile } = useDrawings();
  const [query, setQuery] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const recent = useMemo(
    () => [...(drawings ?? [])].sort((a, b) => b.updatedAt - a.updatedAt),
    [drawings],
  );
  const needle = query.trim().toLowerCase();
  const matches = useMemo(
    () => recent.filter((meta) => meta.name.toLowerCase().includes(needle)),
    [recent, needle],
  );

  return (
    <div className="home">
      <div className="home-bar">
        <SidebarToggle onlyWhenClosed />
      </div>
      <div className="home-content">
        <h1 className="home-title">Welcome to Excalidraw</h1>
        <label className="search-pill">
          <SearchIcon size={16} />
          <input
            type="search"
            placeholder="Search drawings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {needle ? (
          <section className="home-section">
            <h2 className="home-section-title">
              <SearchIcon size={15} /> Results
            </h2>
            {matches.length === 0 ? (
              <p className="home-muted">No drawings match "{query}".</p>
            ) : (
              <div className="recent-grid">
                {matches.map((meta) => (
                  <RecentCard key={meta.id} meta={meta} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {recent.length > 0 && (
              <section className="home-section">
                <h2 className="home-section-title">
                  <ClockIcon size={15} /> Recently visited
                </h2>
                <div className="recent-row">
                  {recent.slice(0, RECENT_LIMIT).map((meta) => (
                    <RecentCard key={meta.id} meta={meta} />
                  ))}
                </div>
              </section>
            )}
            <section className="home-section">
              <h2 className="home-section-title">Get started</h2>
              <div className="tile-row">
                <button type="button" className="tile" onClick={() => void createDrawing()}>
                  <span className="tile-icon">
                    <NewDrawingIcon size={30} />
                  </span>
                  <span className="tile-title">New drawing</span>
                  <span className="tile-text">Start with a blank canvas.</span>
                </button>
                <button type="button" className="tile" onClick={() => importRef.current?.click()}>
                  <span className="tile-icon">
                    <ImportIcon size={30} />
                  </span>
                  <span className="tile-title">Import</span>
                  <span className="tile-text">Open an existing .excalidraw file.</span>
                </button>
              </div>
            </section>
          </>
        )}
        <input
          ref={importRef}
          type="file"
          accept=".excalidraw,.json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file)
              void importFile(file).catch(() =>
                window.alert("That file is not a valid Excalidraw drawing."),
              );
          }}
        />
      </div>
    </div>
  );
}
