import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import type { DrawingContent, DrawingMeta } from "../../domain/drawing";
import { useTheme } from "../../shared/useTheme";
import { useRepository } from "../../storage/RepositoryContext";
import { DrawingCard } from "./DrawingCard";
import { ImportButton } from "./ImportButton";

export function LibraryPage() {
  const repository = useRepository();
  const navigate = useNavigate();
  const [theme, setTheme] = useTheme();
  const [drawings, setDrawings] = useState<DrawingMeta[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    void repository.list().then((list) => {
      if (!cancelled) setDrawings(list);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, version]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (drawings ?? []).filter((meta) => meta.name.toLowerCase().includes(needle));
  }, [drawings, query]);

  const createDrawing = async (name?: string, content?: DrawingContent) => {
    const meta = await repository.create(name, content);
    navigate(`/d/${meta.id}`);
  };

  const handleRename = async (meta: DrawingMeta, name: string) => {
    await repository.rename(meta.id, name);
    refresh();
  };

  const handleDuplicate = async (meta: DrawingMeta) => {
    await repository.duplicate(meta.id);
    refresh();
  };

  const handleDelete = async (meta: DrawingMeta) => {
    if (!window.confirm(`Delete "${meta.name}"? This cannot be undone.`)) return;
    await repository.delete(meta.id);
    refresh();
  };

  return (
    <main className="library">
      <header className="library-header">
        <h1>Drawings</h1>
        <div className="library-tools">
          <input
            type="search"
            placeholder="Search drawings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ImportButton
            onImport={(name, content) => void createDrawing(name, content)}
            onError={setError}
          />
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <button type="button" className="primary" onClick={() => void createDrawing()}>
            New drawing
          </button>
        </div>
      </header>

      {error && (
        <p role="alert" className="library-error">
          {error}
        </p>
      )}

      {drawings === null ? (
        <p className="library-empty">Loading...</p>
      ) : drawings.length === 0 ? (
        <div className="library-empty">
          <p>No drawings yet.</p>
          <button type="button" className="primary" onClick={() => void createDrawing()}>
            Create your first drawing
          </button>
        </div>
      ) : (
        <div className="grid">
          {visible.map((meta) => (
            <DrawingCard
              key={meta.id}
              meta={meta}
              onRename={(item, name) => void handleRename(item, name)}
              onDuplicate={(item) => void handleDuplicate(item)}
              onDelete={(item) => void handleDelete(item)}
            />
          ))}
          {visible.length === 0 && <p className="library-empty">No drawings match "{query}".</p>}
        </div>
      )}
    </main>
  );
}
