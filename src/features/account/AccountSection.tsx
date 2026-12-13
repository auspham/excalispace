import { useState } from "react";
import { useAccount } from "./AccountContext";
import { SetupGuide } from "./guide/SetupGuide";
import { ConnectedPanel } from "./panels/ConnectedPanel";
import { InstallPanel } from "./panels/InstallPanel";
import { MessagePanel } from "./panels/MessagePanel";
import { RepoChooser } from "./panels/RepoChooser";
import { SignedOutPanel } from "./panels/SignedOutPanel";
import type { AccountState } from "./accountModel";

/** The panel for the account's current state. */
function AccountBody({ state, onOpenGuide }: { state: AccountState; onOpenGuide: () => void }) {
  const { choices, cancelChange } = useAccount();
  switch (state.status) {
    case "loading":
      return <MessagePanel message="Checking your GitHub account..." canRetry={false} />;
    case "error":
      return <MessagePanel message={state.message} canRetry />;
    case "signed-out":
      return <SignedOutPanel onOpenGuide={onOpenGuide} />;
    case "needs-install":
      return <InstallPanel onOpenGuide={onOpenGuide} />;
    case "choose-repo":
      return <RepoChooser login={state.login} repos={state.repos} notice={state.notice} />;
    case "ready":
      return choices ? (
        <RepoChooser
          login={state.login}
          repos={choices}
          current={state.repo}
          onCancel={cancelChange}
        />
      ) : (
        <ConnectedPanel login={state.login} repo={state.repo} />
      );
  }
}

/** The settings section for syncing with GitHub. */
export function AccountSection() {
  const { state } = useAccount();
  // Held here, not in a panel, so the guide stays open while the panels change under it.
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <section className="dialog-section">
      <h3 className="dialog-section-title">GitHub sync</h3>
      <AccountBody state={state} onOpenGuide={() => setGuideOpen(true)} />
      {guideOpen && <SetupGuide onClose={() => setGuideOpen(false)} />}
    </section>
  );
}
