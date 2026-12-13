import type { ReactNode } from "react";

interface SettingRowProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** A labelled row in the settings dialog, with its control on the right. */
export function SettingRow({ title, description, children }: SettingRowProps) {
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
