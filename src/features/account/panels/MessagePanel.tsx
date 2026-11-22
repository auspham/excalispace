import { SettingRow } from "../../../shell/settings/SettingRow";
import { useAccount } from "../AccountContext";

/** A note in place of the account, with a way to try again when something failed. */
export function MessagePanel({ message, canRetry }: { message: string; canRetry: boolean }) {
  const { refresh } = useAccount();
  return (
    <SettingRow title="GitHub sync" description={message}>
      {canRetry && (
        <button type="button" className="button" onClick={() => void refresh()}>
          Try again
        </button>
      )}
    </SettingRow>
  );
}
