import { loadFromBlob } from "@excalidraw/excalidraw";
import { useRef } from "react";

import type { DrawingContent } from "../../domain/drawing";

interface ImportButtonProps {
  onImport: (name: string, content: DrawingContent) => void;
  onError: (message: string) => void;
}

export function ImportButton({ onImport, onError }: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    try {
      const restored = await loadFromBlob(file, null, null);
      const name = file.name.replace(/\.(excalidraw|json)$/i, "") || "Imported drawing";
      onImport(name, {
        elements: restored.elements,
        appState: restored.appState,
        files: restored.files,
      });
    } catch {
      onError("That file is not a valid Excalidraw drawing.");
    }
  };

  return (
    <>
      <button type="button" onClick={() => inputRef.current?.click()}>
        Import .excalidraw
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".excalidraw,.json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />
    </>
  );
}
