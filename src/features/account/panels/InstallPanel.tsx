import { ExternalLink } from "lucide-react";
import { SettingRow } from "../../../shell/settings/SettingRow";
import { useAccount } from "../AccountContext";

const STEPS =
  'Create a private repository on GitHub, then install the app on it. On GitHub\'s page choose "Only select repositories" and pick just that one: the app can then see nothing else. Come back to this tab afterwards and it will appear here.';

/** Shown when the app is not installed on any repository yet. */
export function InstallPanel() {
  const { appSlug } = useAccount();
  const installUrl = appSlug ? `https://github.com/apps/${appSlug}/installations/new` : null;

  return (
    <>
      <SettingRow
        title="Install on a repository"
        description={
          installUrl
            ? STEPS
            : "The app's name is missing. Set GITHUB_APP_SLUG (the last part of github.com/apps/...) in .env locally, or in the Netlify site's environment variables in production, then restart."
        }
      >
        {installUrl && (
          <a className="button primary" href={installUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={15} strokeWidth={1.75} /> Install on GitHub
          </a>
        )}
      </SettingRow>
    </>
  );
}
