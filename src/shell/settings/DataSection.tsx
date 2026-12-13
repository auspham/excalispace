import { Download } from "lucide-react";
import { useLibrary } from "../../features/library/LibraryContext";
import { SettingRow } from "./SettingRow";

/** Getting the whole library out as a backup file. */
export function DataSection() {
  const { exportBackup } = useLibrary();

  return (
    <section className="dialog-section">
      <h3 className="dialog-section-title">Data</h3>
      <SettingRow
        title="Library backup"
        description="Download every drawing, folder and favorite as one file. To restore it, drop the file into Import."
      >
        <button type="button" className="button" onClick={() => void exportBackup()}>
          <Download size={15} strokeWidth={1.75} /> Export backup
        </button>
      </SettingRow>
    </section>
  );
}
