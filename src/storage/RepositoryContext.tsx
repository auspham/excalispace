import { type ReactNode, createContext, useContext } from "react";
import type { DrawingRepository } from "./DrawingRepository";

const RepositoryContext = createContext<DrawingRepository | null>(null);

interface RepositoryProviderProps {
  repository: DrawingRepository;
  children: ReactNode;
}

export function RepositoryProvider({ repository, children }: RepositoryProviderProps) {
  return <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): DrawingRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) throw new Error("useRepository must be used inside a RepositoryProvider");
  return repository;
}
