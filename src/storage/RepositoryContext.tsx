import { type ReactNode, createContext, useContext } from "react";
import type { ObservableLibraryRepository } from "./ChangeNotifyingRepository";

const RepositoryContext = createContext<ObservableLibraryRepository | null>(null);

interface RepositoryProviderProps {
  repository: ObservableLibraryRepository;
  children: ReactNode;
}

export function RepositoryProvider({ repository, children }: RepositoryProviderProps) {
  return <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): ObservableLibraryRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) throw new Error("useRepository must be used inside a RepositoryProvider");
  return repository;
}
