import { loadFromBlob } from "@excalidraw/excalidraw";
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useMatch, useNavigate } from "react-router";
import type { DrawingId, DrawingMeta } from "../../domain/drawing";
import type { FolderId, FolderMeta } from "../../domain/folder";
import { countDrawingsIn, descendantIds } from "../../domain/folderTree";
import { TRASH_RETENTION_MS } from "../../shared/constants";
import { downloadBlob } from "../../shared/download";
import { buildBackup, restoreBackup } from "../backup/backup";
import { parseBackup } from "../backup/backupFormat";
import type { ObservableLibraryRepository } from "../../storage/ChangeNotifyingRepository";

/** Name given to a new folder. The UI immediately starts renaming it. */
const DEFAULT_FOLDER_NAME = "New folder";

/**
 * The library as the UI sees it: the data (active and trashed drawings, folders) and every action.
 * Actions report failures to the user themselves, so callers need no error handling.
 */
interface LibraryValue {
  drawings: DrawingMeta[] | null;
  trashed: DrawingMeta[];
  folders: FolderMeta[];
  createDrawing: (folderId?: FolderId | null) => Promise<void>;
  importFile: (file: File, folderId?: FolderId | null) => Promise<void>;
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

/** Shows an error to the user. A dialog is enough for the rare failures that reach here. */
const reportFailure = (error: unknown): void => {
  window.alert(error instanceof Error ? error.message : "Something went wrong.");
};

interface LibraryProviderProps {
  repository: ObservableLibraryRepository;
  children: ReactNode;
}

/**
 * Loads the library and keeps it current. It subscribes to the repository, so any write, including
 * a
 * background autosave, refreshes the lists. On startup it also permanently removes drawings that
 * have been in the trash longer than the retention period.
 */
export function LibraryProvider({ repository, children }: LibraryProviderProps) {
  const navigate = useNavigate();
  const drawingMatch = useMatch("/d/:drawingId");
  const folderMatch = useMatch("/f/:folderId");
  const openDrawingId = drawingMatch?.params.drawingId;
  const openFolderId = folderMatch?.params.folderId;
  const [drawings, setDrawings] = useState<DrawingMeta[] | null>(null);
  const [trashed, setTrashed] = useState<DrawingMeta[]>([]);
  const [folders, setFolders] = useState<FolderMeta[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void Promise.all([
        repository.list(),
        repository.listTrashed(),
        repository.listFolders(),
      ]).then(([drawingList, trashedList, folderList]) => {
        if (cancelled) return;
        setDrawings(drawingList);
        setTrashed(trashedList);
        setFolders(folderList);
      });
    load();
    const unsubscribe = repository.subscribe(load);
    void repository.purgeTrashedBefore(Date.now() - TRASH_RETENTION_MS).catch(() => undefined);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repository]);

  const createDrawing = useCallback(
    async (folderId: FolderId | null = null) => {
      try {
        const meta = await repository.create(undefined, undefined, folderId);
        navigate(`/d/${meta.id}`);
      } catch (error) {
        reportFailure(error);
      }
    },
    [repository, navigate],
  );

  const importFile = useCallback(
    async (file: File, folderId: FolderId | null = null) => {
      try {
        // A backup is also a .json file, so try it as a backup first. Anything else is imported as
        // a drawing.
        if (/\.(json|excalidraw)$/i.test(file.name)) {
          const backup = await file
            .text()
            .then(parseBackup)
            .catch(() => null);
          if (backup) {
            const message = `This is a library backup with ${backup.drawings.length} drawings and ${backup.folders.length} folders. Add them to your library?`;
            if (!window.confirm(message)) return;
            await restoreBackup(repository, backup);
            navigate("/");
            return;
          }
        }
        const restored = await loadFromBlob(file, null, null);
        const name =
          file.name.replace(/(\.excalidraw)?\.(excalidraw|json|png|svg)$/i, "") ||
          "Imported drawing";
        const meta = await repository.create(
          name,
          { elements: restored.elements, appState: restored.appState, files: restored.files },
          folderId,
        );
        navigate(`/d/${meta.id}`);
      } catch {
        window.alert("That file is not a valid Excalidraw drawing or library backup.");
      }
    },
    [repository, navigate],
  );

  const exportBackup = useCallback(async () => {
    try {
      const backup = await buildBackup(repository);
      const day = new Date().toISOString().slice(0, 10);
      downloadBlob(
        new Blob([JSON.stringify(backup)], { type: "application/json" }),
        `excalidraw-library-${day}.json`,
      );
    } catch (error) {
      reportFailure(error);
    }
  }, [repository]);

  const renameDrawing = useCallback(
    async (id: DrawingId, name: string) => {
      await repository.rename(id, name).catch(reportFailure);
    },
    [repository],
  );

  const duplicateDrawing = useCallback(
    async (id: DrawingId) => {
      try {
        const meta = await repository.duplicate(id);
        navigate(`/d/${meta.id}`);
      } catch (error) {
        reportFailure(error);
      }
    },
    [repository, navigate],
  );

  const trashDrawing = useCallback(
    async (meta: DrawingMeta) => {
      if (openDrawingId === meta.id) navigate("/");
      await repository.trash(meta.id).catch(reportFailure);
    },
    [repository, navigate, openDrawingId],
  );

  const restoreDrawing = useCallback(
    async (id: DrawingId) => {
      await repository.restore(id).catch(reportFailure);
    },
    [repository],
  );

  const deleteForever = useCallback(
    async (meta: DrawingMeta) => {
      if (!window.confirm(`Permanently delete "${meta.name}"? This cannot be undone.`)) return;
      await repository.delete(meta.id).catch(reportFailure);
    },
    [repository],
  );

  const emptyTrash = useCallback(async () => {
    if (trashed.length === 0) return;
    const noun = trashed.length === 1 ? "drawing" : "drawings";
    if (!window.confirm(`Permanently delete ${trashed.length} ${noun}? This cannot be undone.`)) {
      return;
    }
    await Promise.all(trashed.map((meta) => repository.delete(meta.id))).catch(reportFailure);
  }, [repository, trashed]);

  const toggleFavorite = useCallback(
    async (meta: DrawingMeta) => {
      await repository.setFavorite(meta.id, !meta.favorite).catch(reportFailure);
    },
    [repository],
  );

  const moveDrawing = useCallback(
    async (id: DrawingId, folderId: FolderId | null) => {
      await repository.moveDrawing(id, folderId).catch(reportFailure);
    },
    [repository],
  );

  const createFolder = useCallback(
    async (parentId: FolderId | null) => {
      try {
        return await repository.createFolder(DEFAULT_FOLDER_NAME, parentId);
      } catch (error) {
        reportFailure(error);
        return null;
      }
    },
    [repository],
  );

  const renameFolder = useCallback(
    async (id: FolderId, name: string) => {
      await repository.renameFolder(id, name).catch(reportFailure);
    },
    [repository],
  );

  const moveFolder = useCallback(
    async (id: FolderId, parentId: FolderId | null) => {
      await repository.moveFolder(id, parentId).catch(reportFailure);
    },
    [repository],
  );

  const deleteFolder = useCallback(
    async (folder: FolderMeta) => {
      const all = drawings ?? [];
      const subfolders = descendantIds(folders, folder.id).size - 1;
      const count = countDrawingsIn(folders, all, folder.id);
      const parts: string[] = [];
      if (count > 0) parts.push(`${count} ${count === 1 ? "drawing" : "drawings"}`);
      if (subfolders > 0)
        parts.push(`${subfolders} ${subfolders === 1 ? "subfolder" : "subfolders"}`);
      const detail =
        parts.length === 0
          ? ""
          : ` It contains ${parts.join(" and ")}.${
              count > 0 ? " Its drawings will be moved to Recently deleted." : ""
            }`;
      if (!window.confirm(`Delete folder "${folder.name}"?${detail}`)) return;

      const doomed = descendantIds(folders, folder.id);
      const openDrawing = all.find((meta) => meta.id === openDrawingId);
      // If the open drawing or folder is about to disappear, go home first so the page is not left
      // showing
      // something that no longer exists.
      const insideDoomed =
        (openFolderId !== undefined && doomed.has(openFolderId as FolderId)) ||
        (openDrawing?.folderId != null && doomed.has(openDrawing.folderId));
      if (insideDoomed) navigate("/");
      await repository.deleteFolder(folder.id).catch(reportFailure);
    },
    [repository, navigate, drawings, folders, openDrawingId, openFolderId],
  );

  const value = useMemo<LibraryValue>(
    () => ({
      drawings,
      trashed,
      folders,
      createDrawing,
      importFile,
      exportBackup,
      renameDrawing,
      duplicateDrawing,
      trashDrawing,
      restoreDrawing,
      deleteForever,
      emptyTrash,
      toggleFavorite,
      moveDrawing,
      createFolder,
      renameFolder,
      moveFolder,
      deleteFolder,
    }),
    [
      drawings,
      trashed,
      folders,
      createDrawing,
      importFile,
      exportBackup,
      renameDrawing,
      duplicateDrawing,
      trashDrawing,
      restoreDrawing,
      deleteForever,
      emptyTrash,
      toggleFavorite,
      moveDrawing,
      createFolder,
      renameFolder,
      moveFolder,
      deleteFolder,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

/** The library data and actions. Throws outside a `LibraryProvider`. */
export function useLibrary(): LibraryValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside a LibraryProvider");
  return value;
}
