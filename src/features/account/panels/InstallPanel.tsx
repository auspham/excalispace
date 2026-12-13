import { ExternalLink } from "lucide-react";
import { SettingRow } from "../../../shell/settings/SettingRow";
import { useAccount } from "../AccountContext";

/** Shown when the app is not installed on any repository yet. */
export function InstallPanel({ onOpenGuide }: { onOpenGuide: () => void }) {
  const { appSlug } = useAccount();
  const installUrl = appSlug ? `https://github.com/apps/${appSlug}/installations/new` : null;

  return (
    <SettingRow
      title="Install on a repository"
      description={
        installUrl
          ? "Install the app on one private repository to keep your drawings in."
          : "The app's name is missing. Set GITHUB_APP_SLUG (the last part of github.com/apps/...) in .env locally, or in the Netlify site's environment variables in production, then restart."
      }
    >
      <div className="guide-row-actions">
        <button type="button" className="button" onClick={onOpenGuide}>
          Set up step by step
        </button>
        {installUrl && (
          <a className="button primary" href={installUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={15} strokeWidth={1.75} /> Install on GitHub
          </a>
        )}
      </div>
    </SettingRow>
  );
}
