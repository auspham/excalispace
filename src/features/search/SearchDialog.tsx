import { useModalDialog } from "../../shared/useModalDialog";
import { useShell } from "../../shell/ShellContext";
import { SearchPanel } from "./SearchPanel";
import { useSearchShortcut } from "./useSearchShortcut";

/**
 * The global search popup. Ctrl+Shift+F or the sidebar button opens it from any page, and picking
 * a result opens that drawing at the matching text.
 */
export function SearchDialog() {
  const { searchOpen, openSearch, closeSearch } = useShell();
  const ref = useModalDialog(searchOpen);
  useSearchShortcut(openSearch);

  return (
    <dialog
      ref={ref}
      className="dialog search-dialog"
      aria-label="Search"
      onClose={closeSearch}
      onClick={(event) => event.target === ref.current && closeSearch()}
    >
      {searchOpen && <SearchPanel onClose={closeSearch} />}
    </dialog>
  );
}
