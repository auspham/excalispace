import { type KeyboardEvent, useMemo, useState } from "react";
import { searchLibrary } from "./searchLibrary";
import { SearchResultList } from "./SearchResultList";
import { useOpenResult } from "./useOpenResult";
import { useSearchEntries } from "./useSearchEntries";

/** How far Up and Down move the highlighted result. */
const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/** What the list shows under the box when there is nothing to pick. */
const statusText = (loading: boolean, query: string): string => {
  if (loading) return "Reading drawings...";
  return query.trim() ? `Nothing matches "${query.trim()}".` : "Type to search every drawing.";
};

/** The search box and its results. It mounts when the search opens, so each open starts fresh. */
export function SearchPanel({ onClose }: { onClose: () => void }) {
  const entries = useSearchEntries();
  const open = useOpenResult(onClose);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = useMemo(() => searchLibrary(entries ?? [], query), [entries, query]);
  const active = Math.min(index, results.length - 1);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      setIndex(Math.max(0, Math.min(results.length - 1, active + step)));
    }
    const picked = results[active];
    if (event.key === "Enter" && picked) open(picked);
  };

  return (
    <div className="search-panel">
      <input
        className="search-input"
        type="text"
        placeholder="Search drawings, folders and text"
        aria-label="Search the library"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
      {results.length > 0 ? (
        <SearchResultList results={results} active={active} onOpen={open} />
      ) : (
        <p className="search-status muted">{statusText(entries === null, query)}</p>
      )}
    </div>
  );
}
