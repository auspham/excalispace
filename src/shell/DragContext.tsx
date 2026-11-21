import { type ReactNode, createContext, useContext, useMemo, useState } from "react";
import type { DrawingId } from "../domain/drawing";
import type { FolderId } from "../domain/folder";

export type DragItem = { kind: "drawing"; id: DrawingId } | { kind: "folder"; id: FolderId };

interface DragValue {
  dragging: DragItem | null;
  setDragging: (item: DragItem | null) => void;
}

const DragContext = createContext<DragValue | null>(null);

export function DragProvider({ children }: { children: ReactNode }) {
  const [dragging, setDragging] = useState<DragItem | null>(null);
  const value = useMemo(() => ({ dragging, setDragging }), [dragging]);
  return <DragContext.Provider value={value}>{children}</DragContext.Provider>;
}

export function useDrag(): DragValue {
  const value = useContext(DragContext);
  if (!value) throw new Error("useDrag must be used inside a DragProvider");
  return value;
}
