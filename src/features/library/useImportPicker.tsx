import { type ReactNode, useRef } from "react";
import type { FolderId } from "../../domain/folder";
import { useLibrary } from "./LibraryContext";

/**
 * A hidden file input plus a function that opens it. Render `input` once and call `open` from any
 * button. Imported drawings go into `folderId`.
 */
export function useImportPicker(folderId: FolderId | null = null): {
  open: () => void;
  input: ReactNode;
} {
  const { importFile } = useLibrary();
  const ref = useRef<HTMLInputElement>(null);
  return {
    open: () => ref.current?.click(),
    input: (
      <input
        ref={ref}
        type="file"
        accept=".excalidraw,.json,.png,.svg,image/png,image/svg+xml,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void importFile(file, folderId);
        }}
      />
    ),
  };
}
