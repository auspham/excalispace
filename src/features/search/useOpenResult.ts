import { useNavigate } from "react-router";
import type { FocusState } from "./focusState";
import type { SearchResult } from "./searchLibrary";

/**
 * Returns a function that closes the search and opens a result's drawing. A text match also tells
 * the editor which element to scroll to and select.
 */
export function useOpenResult(onClose: () => void): (result: SearchResult) => void {
  const navigate = useNavigate();
  return (result) => {
    const state: FocusState | null = result.elementId ? { focusElementId: result.elementId } : null;
    onClose();
    void navigate(`/d/${result.id}`, { state });
  };
}
