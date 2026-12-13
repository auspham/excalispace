import { useEffect, useRef, useState } from "react";
import { droppedFiles, isFileDrag } from "./fileDrag";

/**
 * Lets files be dropped anywhere on the page. `dragging` is true while a file is held over the
 * page, so the caller can show where to drop. Drags that stay inside the page, such as moving a
 * drawing into a folder, are ignored. When `enabled` is false nothing is listened to, so Excalidraw
 * keeps handling drops on the canvas itself.
 */
export function useWindowFileDrop(enabled: boolean, onDrop: (files: File[]) => void): boolean {
  const [dragging, setDragging] = useState(false);
  // Held in a ref so a new callback on every render does not re-attach the listeners, which
  // would end the drag as soon as it started.
  const onDropRef = useRef(onDrop);
  useEffect(() => {
    onDropRef.current = onDrop;
  }, [onDrop]);

  useEffect(() => {
    if (!enabled) return;
    const over = (event: DragEvent) => {
      if (!isFileDrag(event.dataTransfer?.types)) return;
      event.preventDefault();
      setDragging(true);
    };
    // Leaving the window reports no element being entered.
    const leave = (event: DragEvent) => {
      if (event.relatedTarget === null) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      // A drop that something on the page already took, such as the import dialog's drop zone, must
      // not be imported a second time.
      if (event.defaultPrevented || !isFileDrag(event.dataTransfer?.types)) return;
      event.preventDefault();
      setDragging(false);
      onDropRef.current(droppedFiles(event.dataTransfer));
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      setDragging(false);
    };
  }, [enabled]);

  return dragging;
}
