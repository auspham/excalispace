import { useCallback, useState } from "react";
import { stepIndex } from "./presentationModel";

/** Which slide is showing, with ways to move between slides that never go past the first or last. */
export function useSlideIndex(count: number) {
  const [index, setIndex] = useState(0);
  const next = useCallback(() => setIndex((current) => stepIndex(current, 1, count)), [count]);
  const prev = useCallback(() => setIndex((current) => stepIndex(current, -1, count)), [count]);
  const first = useCallback(() => setIndex(0), []);
  const last = useCallback(() => setIndex(count - 1), [count]);
  return { index, next, prev, first, last };
}
