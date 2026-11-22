import { useState } from "react";
import type { DrawingId } from "../../domain/drawing";
import { useRepository } from "../../storage/RepositoryContext";

interface SaveCheckpointFormProps {
  drawingId: DrawingId;
  flush: () => Promise<void>;
}

/** A field and button that save the drawing as it is now as a named version. */
export function SaveCheckpointForm({ drawingId, flush }: SaveCheckpointFormProps) {
  const repository = useRepository();
  const [label, setLabel] = useState("");

  const save = async () => {
    await flush();
    await repository.createCheckpoint(drawingId, label.trim() || undefined);
    setLabel("");
  };

  return (
    <form
      className="history-save"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <input
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        placeholder="Name this version (optional)"
        aria-label="Checkpoint name"
      />
      <button type="submit" className="button primary">
        Save
      </button>
    </form>
  );
}
