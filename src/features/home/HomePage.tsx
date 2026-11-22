import { useState } from "react";
import { PageFrame } from "../../shell/PageFrame";
import { useLibrary } from "../library/LibraryContext";
import { HomeHero } from "./HomeHero";
import { HomeOverview } from "./HomeOverview";
import { HomeSearchResults } from "./HomeSearchResults";

/**
 * The landing page: a search over drawings and folders, then favorites, recent drawings and top
 * level folders. Search also matches the folder a drawing lives in.
 */
export function HomePage() {
  const { drawings, folders } = useLibrary();
  const [query, setQuery] = useState("");
  const isEmpty = drawings !== null && drawings.length === 0 && folders.length === 0;

  return (
    <PageFrame>
      <HomeHero isEmpty={isEmpty} query={query} onQueryChange={setQuery} />
      {query.trim() ? <HomeSearchResults query={query} /> : <HomeOverview />}
    </PageFrame>
  );
}
