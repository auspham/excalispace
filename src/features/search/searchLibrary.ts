import type { DrawingId } from "../../domain/drawing";
import type { SceneText } from "./sceneText";

/** One drawing as the search sees it: its name, folder path and canvas text. */
export interface SearchEntry {
  id: DrawingId;
  name: string;
  path: string;
  texts: readonly SceneText[];
}

/** A line of canvas text cut around one match, so the match can be highlighted. */
export interface Snippet {
  before: string;
  match: string;
  after: string;
}

/** A drawing that matches. `elementId` is the first matching element, or null for a name or folder match. */
export interface SearchResult {
  id: DrawingId;
  name: string;
  path: string;
  count: number;
  snippets: Snippet[];
  elementId: string | null;
}

const MAX_SNIPPETS = 3;
/** How many characters of context a snippet keeps on each side of the match. */
const CONTEXT = 40;

/** How many times `needle` (already lowercased) occurs in `text`, ignoring case. */
export const countMatches = (text: string, needle: string): number =>
  text.toLowerCase().split(needle).length - 1;

const oneLine = (text: string): string => text.replace(/\s+/g, " ");

/** The text around the first match, flattened to one line and trimmed with an ellipsis. */
export const snippetOf = (text: string, needle: string): Snippet => {
  const start = text.toLowerCase().indexOf(needle);
  const end = start + needle.length;
  const from = Math.max(0, start - CONTEXT);
  const to = Math.min(text.length, end + CONTEXT);
  return {
    before: (from > 0 ? "..." : "") + oneLine(text.slice(from, start)),
    match: oneLine(text.slice(start, end)),
    after: oneLine(text.slice(end, to)) + (to < text.length ? "..." : ""),
  };
};

const resultFor = (entry: SearchEntry, needle: string): SearchResult | null => {
  const matching = entry.texts.filter((item) => countMatches(item.text, needle) > 0);
  const textCount = matching.reduce((sum, item) => sum + countMatches(item.text, needle), 0);
  const count = countMatches(entry.name, needle) + countMatches(entry.path, needle) + textCount;
  if (count === 0) return null;
  return {
    id: entry.id,
    name: entry.name,
    path: entry.path,
    count,
    snippets: matching.slice(0, MAX_SNIPPETS).map((item) => snippetOf(item.text, needle)),
    elementId: matching[0]?.elementId ?? null,
  };
};

/**
 * The drawings that contain `query` in their name, folder path or canvas text, ignoring case,
 * with the most matches first. A blank query matches nothing.
 */
export const searchLibrary = (entries: readonly SearchEntry[], query: string): SearchResult[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return entries
    .map((entry) => resultFor(entry, needle))
    .filter((result) => result !== null)
    .sort((a, b) => b.count - a.count);
};
