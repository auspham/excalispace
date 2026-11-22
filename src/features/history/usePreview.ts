import { useEffect, useState } from "react";
import type { CheckpointId } from "../../domain/checkpoint";
import type { Theme } from "../../shared/settingsModel";
import { useRepository } from "../../storage/RepositoryContext";
import { type PreviewResult, loadPreview } from "./previewSvg";

/** The rendered preview of a version, or null while it is still loading. */
export function usePreview(checkpointId: CheckpointId, theme: Theme): PreviewResult | null {
  const repository = useRepository();
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadPreview(repository, checkpointId, theme).then((loaded) => {
      if (!cancelled) setResult(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, checkpointId, theme]);

  return result;
}
