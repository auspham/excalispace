import { type ReactNode, createContext, useContext, useMemo } from "react";
import { useNavigate } from "react-router";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import type { ObservableLibraryRepository } from "../../storage/ChangeNotifyingRepository";
import { buildLibraryValue } from "./libraryValue";
import { useLibraryData } from "./useLibraryData";
import { useOpenItem } from "./useOpenItem";

/**
 * The library as the UI sees it: the data (active and trashed drawings, folders) and every action.
 * Actions report failures to the user themselves, so callers need no error handling.
 */
export interface LibraryValue {
  drawings: DrawingMeta[] | null;
  trashed: DrawingMeta[];
  folders: FolderMeta[];
  createDrawing: (folderId?: FolderId | null) => Promise<void>;
  importFiles: (files: readonly File[], folderId?: FolderId | null) => Promise<void>;
  exportBackup: () => Promise<void>;
  renameDrawing: (id: DrawingId, name: string) => Promise<void>;
  duplicateDrawing: (id: DrawingId) => Promise<void>;
  trashDrawing: (meta: DrawingMeta) => Promise<void>;
  restoreDrawing: (id: DrawingId) => Promise<void>;
  deleteForever: (meta: DrawingMeta) => Promise<void>;
  emptyTrash: () => Promise<void>;
  toggleFavorite: (meta: DrawingMeta) => Promise<void>;
  moveDrawing: (id: DrawingId, folderId: FolderId | null) => Promise<void>;
  createFolder: (parentId: FolderId | null) => Promise<FolderMeta | null>;
  renameFolder: (id: FolderId, name: string) => Promise<void>;
  moveFolder: (id: FolderId, parentId: FolderId | null) => Promise<void>;
  deleteFolder: (folder: FolderMeta) => Promise<void>;
}

const LibraryContext = createContext<LibraryValue | null>(null);

interface LibraryProviderProps {
  repository: ObservableLibraryRepository;
  children: ReactNode;
}

/** Provides the library to the page. Needs the router, because many actions navigate. */
export function LibraryProvider({ repository, children }: LibraryProviderProps) {
  const navigate = useNavigate();
  const data = useLibraryData(repository);
  const open = useOpenItem();
  const value = useMemo(
    () => buildLibraryValue(repository, navigate, { ...data, open }),
    [repository, navigate, data, open],
  );
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

/** The library data and actions. Throws outside a `LibraryProvider`. */
export function useLibrary(): LibraryValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside a LibraryProvider");
  return value;
}
