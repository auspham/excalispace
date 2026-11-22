import { type SegmentedOption, Segmented } from "../../shared/Segmented";
import { useSettings } from "../../shared/settings";
import type { SortKey } from "../../shared/settingsModel";
import { SettingRow } from "./SettingRow";

const SORT_OPTIONS: readonly SegmentedOption<SortKey>[] = [
  { value: "created", label: "Newest" },
  { value: "modified", label: "Recently edited" },
  { value: "name", label: "Name" },
];

/** How drawings are ordered. */
export function LibrarySettingsSection() {
  const { settings, setSort } = useSettings();

  return (
    <section className="dialog-section">
      <h3 className="dialog-section-title">Library</h3>
      <SettingRow
        title="Sort drawings by"
        description="Order of drawings in the sidebar and in folders."
      >
        <Segmented
          label="Sort drawings by"
          value={settings.sort}
          options={SORT_OPTIONS}
          onChange={setSort}
        />
      </SettingRow>
    </section>
  );
}
