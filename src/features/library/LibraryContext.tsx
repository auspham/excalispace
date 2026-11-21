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
import type { ObservableLibraryRepository } from "../../storage/ChangeNotifyingRepository";

const DEFAULT_FOLDER_NAME = "New folder";

interface LibraryValue {
  drawings: DrawingMeta[] | null;
  folders: FolderMeta[];
  createDrawing: (folderId?: FolderId | null) => Promise<void>;
  importFile: (file: File, folderId?: FolderId | null) => Promise<void>;
  renameDrawing: (id: DrawingId, name: string) => Promise<void>;
  duplicateDrawing: (id: DrawingId) => Promise<void>;
  deleteDrawing: (meta: DrawingMeta) => Promise<void>;
  moveDrawing: (id: DrawingId, folderId: FolderId | null) => Promise<void>;
  createFolder: (parentId: FolderId | null) => Promise<FolderMeta | null>;
  renameFolder: (id: FolderId, name: string) => Promise<void>;
  moveFolder: (id: FolderId, parentId: FolderId | null) => Promise<void>;
  deleteFolder: (folder: FolderMeta) => Promise<void>;
}

const LibraryContext = createContext<LibraryValue | null>(null);

const reportFailure = (error: unknown): void => {
  window.alert(error instanceof Error ? error.message : "Something went wrong.");
};

interface LibraryProviderProps {
  repository: ObservableLibraryRepository;
  children: ReactNode;
}

export function LibraryProvider({ repository, children }: LibraryProviderProps) {
  const navigate = useNavigate();
  const drawingMatch = useMatch("/d/:drawingId");
  const folderMatch = useMatch("/f/:folderId");
  const openDrawingId = drawingMatch?.params.drawingId;
  const openFolderId = folderMatch?.params.folderId;
  const [drawings, setDrawings] = useState<DrawingMeta[] | null>(null);
  const [folders, setFolders] = useState<FolderMeta[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void Promise.all([repository.list(), repository.listFolders()]).then(
        ([drawingList, folderList]) => {
          if (cancelled) return;
          setDrawings(drawingList);
          setFolders(folderList);
        },
      );
    load();
    const unsubscribe = repository.subscribe(load);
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
        const restored = await loadFromBlob(file, null, null);
        const name = file.name.replace(/\.(excalidraw|json)$/i, "") || "Imported drawing";
        const meta = await repository.create(
          name,
          { elements: restored.elements, appState: restored.appState, files: restored.files },
          folderId,
        );
        navigate(`/d/${meta.id}`);
      } catch {
        window.alert("That file is not a valid Excalidraw drawing.");
      }
    },
    [repository, navigate],
  );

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

  const deleteDrawing = useCallback(
    async (meta: DrawingMeta) => {
      if (!window.confirm(`Delete "${meta.name}"? This cannot be undone.`)) return;
      if (openDrawingId === meta.id) navigate("/");
      await repository.delete(meta.id).catch(reportFailure);
    },
    [repository, navigate, openDrawingId],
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
      const contents =
        count === 0 && subfolders === 0
          ? ""
          : ` and everything inside it (${count} ${count === 1 ? "drawing" : "drawings"}${
              subfolders > 0
                ? `, ${subfolders} ${subfolders === 1 ? "subfolder" : "subfolders"}`
                : ""
            })`;
      if (!window.confirm(`Delete folder "${folder.name}"${contents}? This cannot be undone.`))
        return;

      const doomed = descendantIds(folders, folder.id);
      const openDrawing = all.find((meta) => meta.id === openDrawingId);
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
      folders,
      createDrawing,
      importFile,
      renameDrawing,
      duplicateDrawing,
      deleteDrawing,
      moveDrawing,
      createFolder,
      renameFolder,
      moveFolder,
      deleteFolder,
    }),
    [
      drawings,
      folders,
      createDrawing,
      importFile,
      renameDrawing,
      duplicateDrawing,
      deleteDrawing,
      moveDrawing,
      createFolder,
      renameFolder,
      moveFolder,
      deleteFolder,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside a LibraryProvider");
  return value;
}
