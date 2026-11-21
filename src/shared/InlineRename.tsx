import { useRef, useState } from "react";

interface InlineRenameProps {
  initial: string;
  className?: string;
  onDone: (name: string | null) => void;
}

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
