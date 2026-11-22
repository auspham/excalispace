import { useEffect, useState } from "react";
import type { CheckpointMeta } from "../../domain/checkpoint";
import type { DrawingId } from "../../domain/drawing";
import { useRepository } from "../../storage/RepositoryContext";

/**
 * A drawing's saved versions, newest first, or null until they have loaded. It refreshes whenever
 * storage changes, so new automatic versions appear while the user draws.
 */
export function useCheckpoints(drawingId: DrawingId): CheckpointMeta[] | null {
  const repository = useRepository();
  const [checkpoints, setCheckpoints] = useState<CheckpointMeta[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void repository.listCheckpoints(drawingId).then((list) => {
        if (!cancelled) setCheckpoints(list);
      });
    load();
    const unsubscribe = repository.subscribe(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repository, drawingId]);

  return checkpoints;
}
