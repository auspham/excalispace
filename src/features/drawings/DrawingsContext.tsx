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
import type { ObservableDrawingRepository } from "../../storage/ChangeNotifyingRepository";

interface DrawingsValue {
  drawings: DrawingMeta[] | null;
  createDrawing: () => Promise<void>;
  importFile: (file: File) => Promise<void>;
  renameDrawing: (id: DrawingId, name: string) => Promise<void>;
  duplicateDrawing: (id: DrawingId) => Promise<void>;
  deleteDrawing: (meta: DrawingMeta) => Promise<void>;
}

const DrawingsContext = createContext<DrawingsValue | null>(null);

interface DrawingsProviderProps {
  repository: ObservableDrawingRepository;
  children: ReactNode;
}

export function DrawingsProvider({ repository, children }: DrawingsProviderProps) {
  const navigate = useNavigate();
  const openMatch = useMatch("/d/:drawingId");
  const openId = openMatch?.params.drawingId;
  const [drawings, setDrawings] = useState<DrawingMeta[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void repository.list().then((list) => {
        if (!cancelled) setDrawings(list);
      });
    load();
    const unsubscribe = repository.subscribe(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repository]);

  const createDrawing = useCallback(async () => {
    const meta = await repository.create();
    navigate(`/d/${meta.id}`);
  }, [repository, navigate]);

  const importFile = useCallback(
    async (file: File) => {
      const restored = await loadFromBlob(file, null, null);
      const name = file.name.replace(/\.(excalidraw|json)$/i, "") || "Imported drawing";
      const meta = await repository.create(name, {
        elements: restored.elements,
        appState: restored.appState,
        files: restored.files,
      });
      navigate(`/d/${meta.id}`);
    },
    [repository, navigate],
  );

  const renameDrawing = useCallback(
    async (id: DrawingId, name: string) => {
      await repository.rename(id, name);
    },
    [repository],
  );

  const duplicateDrawing = useCallback(
    async (id: DrawingId) => {
      const meta = await repository.duplicate(id);
      navigate(`/d/${meta.id}`);
    },
    [repository, navigate],
  );

  const deleteDrawing = useCallback(
    async (meta: DrawingMeta) => {
      if (!window.confirm(`Delete "${meta.name}"? This cannot be undone.`)) return;
      if (openId === meta.id) navigate("/");
      await repository.delete(meta.id);
    },
    [repository, navigate, openId],
  );

  const value = useMemo(
    () => ({ drawings, createDrawing, importFile, renameDrawing, duplicateDrawing, deleteDrawing }),
    [drawings, createDrawing, importFile, renameDrawing, duplicateDrawing, deleteDrawing],
  );

  return <DrawingsContext.Provider value={value}>{children}</DrawingsContext.Provider>;
}

export function useDrawings(): DrawingsValue {
  const value = useContext(DrawingsContext);
  if (!value) throw new Error("useDrawings must be used inside a DrawingsProvider");
  return value;
}
