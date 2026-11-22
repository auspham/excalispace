import { useAccount } from "../AccountContext";

/**
 * The app only sees the repos chosen when it was installed. This links to GitHub's page for adding
 * more. Coming back to the tab refreshes the list, so nothing else needs clicking.
 */
export function AddRepoLink() {
  const { appSlug } = useAccount();
  if (!appSlug) return null;

  return (
    <p className="setting-description">
      Missing one?{" "}
      <a
        href={`https://github.com/apps/${appSlug}/installations/new`}
        target="_blank"
        rel="noreferrer"
      >
        Give the app access to another repository
      </a>
      , then come back to this tab.
    </p>
  );
}
