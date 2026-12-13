import { LogIn } from "lucide-react";
import { startSignIn } from "../../../cloud/authClient";
import { SettingRow } from "../../../shell/settings/SettingRow";

/** The first step: sign in with GitHub. */
export function SignedOutPanel({ onOpenGuide }: { onOpenGuide: () => void }) {
  return (
    <SettingRow
      title="Sync with GitHub"
      description="Keep your drawings in a private repository that you choose, and open them on any device. Until you sign in, drawings stay in this browser."
    >
      <div className="guide-row-actions">
        <button type="button" className="button" onClick={onOpenGuide}>
          Set up step by step
        </button>
        <button type="button" className="button primary" onClick={startSignIn}>
          <LogIn size={15} strokeWidth={1.75} /> Sign in with GitHub
        </button>
      </div>
    </SettingRow>
  );
}
