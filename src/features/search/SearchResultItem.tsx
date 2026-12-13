import { classNames } from "../../shared/classNames";
import type { SearchResult, Snippet } from "./searchLibrary";

function SnippetLine({ snippet }: { snippet: Snippet }) {
  return (
    <span className="search-snippet">
      {snippet.before}
      <mark>{snippet.match}</mark>
      {snippet.after}
    </span>
  );
}

interface SearchResultItemProps {
  result: SearchResult;
  active: boolean;
  onOpen: () => void;
}

/** One matching drawing: its name, folder path, how many matches, and a few lines of canvas text. */
export function SearchResultItem({ result, active, onOpen }: SearchResultItemProps) {
  return (
    <li
      className={classNames("search-result", active && "active")}
      role="option"
      aria-selected={active}
      onClick={onOpen}
    >
      <div className="search-result-head">
        <span className="search-result-name">{result.name}</span>
        <span className="search-result-count">
          {result.count} {result.count === 1 ? "match" : "matches"}
        </span>
      </div>
      {result.path && <span className="search-result-path">{result.path}</span>}
      {result.snippets.map((snippet, index) => (
        <SnippetLine key={index} snippet={snippet} />
      ))}
    </li>
  );
}
