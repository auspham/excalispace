import { useEffect, useRef } from "react";
import type { SearchResult } from "./searchLibrary";
import { SearchResultItem } from "./SearchResultItem";

interface SearchResultListProps {
  results: readonly SearchResult[];
  active: number;
  onOpen: (result: SearchResult) => void;
}

/** The matching drawings. The highlighted one is kept in view as Up and Down move through them. */
export function SearchResultList({ results, active, onOpen }: SearchResultListProps) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <ul ref={listRef} className="search-results" role="listbox" aria-label="Results">
      {results.map((result, position) => (
        <SearchResultItem
          key={result.id}
          result={result}
          active={position === active}
          onOpen={() => onOpen(result)}
        />
      ))}
    </ul>
  );
}
