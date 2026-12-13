import { type ReactNode, createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { ServerTokenSource } from "../../cloud/authClient";
import { GitHubClient } from "../../cloud/GitHubClient";
import type { SyncStatus } from "../../sync/syncStatus";
import { type RemoteChange, IDLE_SIGNAL, useSyncEngine } from "./useSyncEngine";
import { useFirstName } from "./useFirstName";
import { useAccountState } from "./useAccountState";
import { useAppSlug } from "./useAppSlug";
import type { SyncRuntime } from "./syncRuntime";

type AccountActions = ReturnType<typeof useAccountState>;

/** The account, what sync is doing, and what the user can do about either. */
export interface AccountValue extends AccountActions {
  appSlug: string | null;
  /** The signed in user's first name, for greetings. Null when signed out. */
  firstName: string | null;
  syncStatus: SyncStatus;
  /** Syncs now. Does nothing when no repo is connected. */
  syncNow: () => Promise<void>;
  /** The last time sync changed drawings on this device, so an open editor can reload. */
  remoteChange: RemoteChange | null;
}

const AccountContext = createContext<AccountValue | null>(null);

/** Provides the GitHub account and runs sync while a repo is connected. */
export function AccountProvider({
  runtime,
  children,
}: {
  runtime: SyncRuntime;
  children: ReactNode;
}) {
  const tokens = useMemo(() => new ServerTokenSource(), []);
  const client = useMemo(() => new GitHubClient(tokens), [tokens]);
  const account = useAccountState(tokens, client, runtime.replica);
  const { engine, remoteChange } = useSyncEngine(account.state, client, runtime, account.refresh);
  const signal = engine?.status ?? IDLE_SIGNAL;
  const syncStatus = useSyncExternalStore(signal.subscribe, signal.get);
  const appSlug = useAppSlug();
  const firstName = useFirstName(account.state, client);

  const value = useMemo<AccountValue>(
    () => ({
      ...account,
      appSlug,
      firstName,
      syncStatus,
      remoteChange,
      syncNow: async () => void (await engine?.syncNow()),
    }),
    [account, appSlug, firstName, syncStatus, remoteChange, engine],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

/** The account and sync. Throws outside an `AccountProvider`. */
export function useAccount(): AccountValue {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount must be used inside an AccountProvider");
  return value;
}
