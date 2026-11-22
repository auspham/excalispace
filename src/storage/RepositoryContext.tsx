import { type ReactNode, createContext, useContext } from "react";
import type { ObservableLibraryRepository } from "./ChangeNotifyingRepository";

const RepositoryContext = createContext<ObservableLibraryRepository | null>(null);

interface RepositoryProviderProps {
  repository: ObservableLibraryRepository;
  children: ReactNode;
}

/** Makes the repository available to every component below it. */
export function RepositoryProvider({ repository, children }: RepositoryProviderProps) {
  return <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>;
}

/** Returns the repository. Throws if used outside a `RepositoryProvider`. */
export function useRepository(): ObservableLibraryRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) throw new Error("useRepository must be used inside a RepositoryProvider");
  return repository;
}
