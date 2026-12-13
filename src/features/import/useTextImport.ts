import { useState } from "react";
import { useNavigate } from "react-router";
import type { FolderId } from "../../domain/folder";
import { useRepository } from "../../storage/RepositoryContext";
import { importText } from "./importText";

/** The pasted text, the wait while it is converted, and why it was refused. Calls `onDone` after a success. */
export function useTextImport(folderId: FolderId | null, onDone: () => void) {
  const repository = useRepository();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const failure = await importText(repository, navigate, text, folderId);
    setBusy(false);
    setProblem(failure);
    if (failure === null) onDone();
  };

  return { text, setText, problem, busy, submit };
}
