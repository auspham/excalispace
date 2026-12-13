import { Monitor, Moon, Sun } from "lucide-react";
import { type SegmentedOption, Segmented } from "../../shared/Segmented";
import { useSettings } from "../../shared/settings";
import type { AppPreference, CanvasPreference, Theme, UiSize } from "../../shared/settingsModel";
import { SettingRow } from "./SettingRow";

const APP_OPTIONS: readonly SegmentedOption<AppPreference>[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const CANVAS_OPTIONS: readonly SegmentedOption<CanvasPreference>[] = [
  { value: "match", label: "Match app", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const SIZE_OPTIONS: readonly SegmentedOption<UiSize>[] = [
  { value: "small", label: "Small" },
  { value: "default", label: "Default" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
];

/** A miniature of the app with its sidebar and canvas, drawn in the themes currently in effect. */
function ThemePreview({ appTheme, canvasTheme }: { appTheme: Theme; canvasTheme: Theme }) {
  return (
    <div className="theme-preview" data-theme={appTheme} aria-hidden="true">
      <div className="theme-preview-sidebar">
        <span />
        <span />
        <span />
      </div>
      <div className="theme-preview-canvas" data-theme={canvasTheme}>
        <div className="theme-preview-shape rect" />
        <div className="theme-preview-shape circle" />
      </div>
    </div>
  );
}

/** The app theme and the canvas theme, which are chosen separately. */
export function AppearanceSection() {
  const { settings, appTheme, canvasTheme, setAppPreference, setCanvasPreference, setUiSize } =
    useSettings();

  return (
    <section className="dialog-section">
      <h3 className="dialog-section-title">Appearance</h3>
      <ThemePreview appTheme={appTheme} canvasTheme={canvasTheme} />
      <SettingRow title="App theme" description="The sidebar, library and menus.">
        <Segmented
          label="App theme"
          value={settings.app}
          options={APP_OPTIONS}
          onChange={setAppPreference}
        />
      </SettingRow>
      <SettingRow
        title="Canvas theme"
        description="The drawing surface and its toolbars. Match app follows the app theme."
      >
        <Segmented
          label="Canvas theme"
          value={settings.canvas}
          options={CANVAS_OPTIONS}
          onChange={setCanvasPreference}
        />
      </SettingRow>
      <SettingRow
        title="Interface size"
        description="The size of text in the sidebar, library and menus."
      >
        <Segmented
          label="Interface size"
          value={settings.uiSize}
          options={SIZE_OPTIONS}
          onChange={setUiSize}
        />
      </SettingRow>
    </section>
  );
}
