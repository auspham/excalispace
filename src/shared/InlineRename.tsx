import { useRef, useState } from "react";

interface InlineRenameProps {
  initial: string;
  className?: string;
  onDone: (name: string | null) => void;
}

/**
 * A text field for renaming in place. Enter or leaving the field commits, Escape cancels. It calls
 * `onDone` exactly once, with the new name or null when nothing changed.
 */
export function InlineRename({ initial, className, onDone }: InlineRenameProps) {
  const [draft, setDraft] = useState(initial);
  const finished = useRef(false);

  const finish = (commit: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const name = draft.trim();
    onDone(commit && name && name !== initial ? name : null);
  };

  return (
    <input
      className={`inline-rename${className ? ` ${className}` : ""}`}
      value={draft}
      autoFocus
      aria-label="Name"
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => finish(true)}
      onClick={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish(true);
        if (event.key === "Escape") finish(false);
      }}
    />
  );
}
