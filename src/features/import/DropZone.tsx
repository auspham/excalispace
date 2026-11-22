import { Upload } from "lucide-react";
import { type DragEvent, type RefObject, useRef, useState } from "react";
import { classNames } from "../../shared/classNames";
import { droppedFiles, isFileDrag } from "./fileDrag";

/** The invisible field behind the drop zone that opens the file chooser. */
function HiddenFileInput({
  input,
  onFiles,
}: {
  input: RefObject<HTMLInputElement | null>;
  onFiles: (files: File[]) => void;
}) {
  return (
    <input
      ref={input}
      type="file"
      accept={ACCEPT}
      multiple
      hidden
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        event.target.value = "";
        if (files.length > 0) onFiles(files);
      }}
    />
  );
}

const ACCEPT = ".excalidraw,.json,.png,.svg,image/png,image/svg+xml,application/json";

/** A target to drop files on, or to click to choose them. Accepts several at once. */
export function DropZone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setOver(false);
    onFiles(droppedFiles(event.dataTransfer));
  };

  return (
    <button
      type="button"
      className={classNames("dropzone", over && "over")}
      onClick={() => input.current?.click()}
      onDragOver={(event: DragEvent) => {
        if (!isFileDrag(event.dataTransfer.types)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <Upload size={22} strokeWidth={1.5} />
      <span className="dropzone-title">Drop files here, or click to choose</span>
      <span className="muted">
        .excalidraw files, PNG or SVG exported with the drawing, or a library backup
      </span>
      <HiddenFileInput input={input} onFiles={onFiles} />
    </button>
  );
}
