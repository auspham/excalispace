import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Download } from "lucide-react";
import { useState } from "react";
import { Menu, type MenuPosition } from "../../shared/Menu";
import { exportEntries } from "./exportEntries";
import { useExport } from "./useExport";

/** How far left of the button's right edge the menu starts, so it opens under the button. */
const MENU_WIDTH_PX = 230;

/** The export button and its menu of formats. */
export function ExportMenu({ api, name }: { api: ExcalidrawImperativeAPI | null; name: string }) {
  const [menuAt, setMenuAt] = useState<MenuPosition | null>(null);
  const { run, busy } = useExport(api, name);

  return (
    <>
      <button
        type="button"
        className="icon-button"
        disabled={!api || busy}
        aria-label="Export"
        aria-haspopup="menu"
        title={busy ? "Exporting..." : "Export"}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setMenuAt({ x: rect.right - MENU_WIDTH_PX, y: rect.bottom + 6 });
        }}
      >
        <Download size={17} strokeWidth={1.75} />
      </button>
      {menuAt && (
        <Menu
          position={menuAt}
          entries={exportEntries((format) => void run(format))}
          onClose={() => setMenuAt(null)}
        />
      )}
    </>
  );
}
