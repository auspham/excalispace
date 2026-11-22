import { useAccount } from "./AccountContext";
import { ConnectedPanel } from "./panels/ConnectedPanel";
import { InstallPanel } from "./panels/InstallPanel";
import { MessagePanel } from "./panels/MessagePanel";
import { RepoChooser } from "./panels/RepoChooser";
import { SignedOutPanel } from "./panels/SignedOutPanel";
import type { AccountState } from "./accountModel";

/** The panel for the account's current state. */
function AccountBody({ state }: { state: AccountState }) {
  const { choices, cancelChange } = useAccount();
  switch (state.status) {
    case "loading":
      return <MessagePanel message="Checking your GitHub account..." canRetry={false} />;
    case "error":
      return <MessagePanel message={state.message} canRetry />;
    case "signed-out":
      return <SignedOutPanel />;
    case "needs-install":
      return <InstallPanel />;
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
  return (
    <section className="dialog-section">
      <h3 className="dialog-section-title">GitHub sync</h3>
      <AccountBody state={state} />
    </section>
  );
}
