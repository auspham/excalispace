import { Search } from "lucide-react";
import { CreateActions } from "../library/CreateActions";
import { useAccount } from "../account/AccountContext";
import { SyncingNote } from "../account/SyncingNote";
import { useFirstSyncPending } from "../account/useFirstSyncPending";
import { greetingFor } from "./homeSearch";

interface HomeHeroProps {
  isEmpty: boolean;
  query: string;
  onQueryChange: (query: string) => void;
}

/** The top of the home page: a greeting, the search field and the create buttons. */
export function HomeHero({ isEmpty, query, onQueryChange }: HomeHeroProps) {
  const { firstName } = useAccount();
  const syncing = useFirstSyncPending();
  return (
    <header className="hero">
      <h1 className="hero-title">{greetingFor(new Date().getHours(), firstName)}</h1>
      {syncing ? (
        <SyncingNote className="hero-subtitle hero-syncing" />
      ) : (
        <p className="hero-subtitle">
          {isEmpty ? "Start your first drawing." : "Pick up where you left off."}
        </p>
      )}
      <label className="search">
        <Search size={17} strokeWidth={1.75} />
        <input
          type="search"
          placeholder="Search drawings and folders"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>
      <CreateActions folderId={null} />
    </header>
  );
}
