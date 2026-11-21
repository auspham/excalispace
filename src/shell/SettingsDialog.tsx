import { Monitor, Moon, Sun, X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { type SegmentedOption, Segmented } from "../shared/Segmented";
import { useAppearance } from "../shared/appearance";
import type { AppPreference, CanvasPreference } from "../shared/appearanceModel";
import { useShell } from "./ShellContext";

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

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="setting-row">
      <div className="setting-text">
        <div className="setting-title">{title}</div>
        <div className="setting-description">{description}</div>
      </div>
      {children}
    </div>
  );
}

export function SettingsDialog() {
  const { settingsOpen, closeSettings } = useShell();
  const { settings, appTheme, canvasTheme, setAppPreference, setCanvasPreference } =
    useAppearance();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (settingsOpen && !dialog.open) dialog.showModal();
    if (!settingsOpen && dialog.open) dialog.close();
  }, [settingsOpen]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="settings-title"
      onClose={closeSettings}
      onClick={(event) => {
        if (event.target === ref.current) closeSettings();
      }}
    >
      <div className="dialog-panel">
        <header className="dialog-header">
          <h2 id="settings-title">Settings</h2>
          <button
            type="button"
            className="icon-button"
            onClick={closeSettings}
            aria-label="Close settings"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </header>

        <section className="dialog-section">
          <h3 className="dialog-section-title">Appearance</h3>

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
        </section>
      </div>
    </dialog>
  );
}
