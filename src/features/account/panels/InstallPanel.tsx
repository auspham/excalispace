import { ExternalLink } from "lucide-react";
import { SettingRow } from "../../../shell/settings/SettingRow";
import { useAccount } from "../AccountContext";
import { SignOutButton } from "./SignOutButton";

const STEPS =
  'Create a private repository on GitHub, then install the app on it. On GitHub\'s page choose "Only select repositories" and pick just that one: the app can then see nothing else.';

/** Shown when the app is not installed on any repository yet. */
export function InstallPanel({ login }: { login: string }) {
  const { appSlug, refresh } = useAccount();
  const installUrl = appSlug ? `https://github.com/apps/${appSlug}/installations/new` : null;

  return (
    <>
      <SettingRow
        title={`Signed in as ${login}`}
        description="Now choose where your drawings are kept."
      >
        <SignOutButton />
      </SettingRow>
      <SettingRow
        title="Install on a repository"
        description={
          installUrl
            ? STEPS
            : "The app's name is missing. Set GITHUB_APP_SLUG (the last part of github.com/apps/...) in .dev.vars, or as a Worker secret in production, then restart."
        }
      >
        {installUrl && (
          <a className="button primary" href={installUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={15} strokeWidth={1.75} /> Install on GitHub
          </a>
        )}
        <button type="button" className="button" onClick={() => void refresh()}>
          I have installed it
        </button>
      </SettingRow>
    </>
  );
}
