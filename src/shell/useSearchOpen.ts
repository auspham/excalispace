import { useCallback, useMemo, useState } from "react";

/** Whether the global search popup is open, with stable functions to open and close it. */
export function useSearchOpen() {
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  return useMemo(
    () => ({ searchOpen, openSearch, closeSearch }),
    [searchOpen, openSearch, closeSearch],
  );
}
