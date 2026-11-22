import type { FolderId } from "../../domain/folder";
import { useTextImport } from "./useTextImport";

const PLACEHOLDER = [
  "graph TD",
  "  A[Start] --> B{Choose}",
  "  B --> C[One]",
  "  B --> D[Two]",
].join("\n");

/** A field for pasting Mermaid code or Excalidraw JSON, and the button that turns it into a drawing. */
export function TextImport({
  folderId,
  onDone,
}: {
  folderId: FolderId | null;
  onDone: () => void;
}) {
  const { text, setText, problem, busy, submit } = useTextImport(folderId, onDone);

  return (
    <div className="text-import">
      <label className="setting-title" htmlFor="import-text">
        Or paste Mermaid code or Excalidraw JSON
      </label>
      <textarea
        id="import-text"
        value={text}
        placeholder={PLACEHOLDER}
        spellCheck={false}
        onChange={(event) => setText(event.target.value)}
      />
      {problem && (
        <p className="account-error" role="alert">
          {problem}
        </p>
      )}
      <div className="account-actions">
        <button
          type="button"
          className="button primary"
          disabled={busy || text.trim() === ""}
          onClick={() => void submit()}
        >
          {busy ? "Converting..." : "Create drawing"}
        </button>
      </div>
    </div>
  );
}
