import "@excalidraw/excalidraw/index.css";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif";
import "@fontsource/instrument-serif/400-italic.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { LibraryProvider } from "./features/library/LibraryContext";
import { ShellProvider } from "./shell/ShellContext";
import { SettingsProvider } from "./shared/settings";
import { AccountProvider } from "./features/account/AccountContext";
import { registerWorkerInProduction } from "./pwa/registerWorker";
import { requestPersistentStorage } from "./pwa/persistentStorage";
import { ChangeNotifyingRepository } from "./storage/ChangeNotifyingRepository";
import { LocalDrawingRepository } from "./storage/local/LocalDrawingRepository";
import { SyncStateStore } from "./storage/local/SyncStateStore";
import { SyncTrackingRepository } from "./storage/SyncTrackingRepository";
import { SyncTrigger } from "./storage/SyncTrigger";
import { LocalReplica } from "./sync/LocalReplica";
import { openLibraryDb } from "./storage/local/db";
import { RepositoryProvider } from "./storage/RepositoryContext";
import "./styles/index.css";

// The database must be open before the first render so every component can assume storage is ready.
// Writes are recorded for syncing, and the UI hears about them through the outer wrapper.
const db = await openLibraryDb();
const trigger = new SyncTrigger();
const tracked = new SyncTrackingRepository(
  new LocalDrawingRepository(db),
  new SyncStateStore(db),
  trigger,
);
const repository = new ChangeNotifyingRepository(tracked);
const syncRuntime = {
  replica: new LocalReplica(db),
  trigger,
  notifyChanged: () => repository.notifyChanged(),
};

// Provider order matters. Settings come first because everything uses them, then storage, the
// router, the library (which navigates, so it needs the router), the GitHub account and the shell.
createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <SettingsProvider>
      <RepositoryProvider repository={repository}>
        <BrowserRouter>
          <LibraryProvider repository={repository}>
            <AccountProvider runtime={syncRuntime}>
              <ShellProvider>
                <App />
              </ShellProvider>
            </AccountProvider>
          </LibraryProvider>
        </BrowserRouter>
      </RepositoryProvider>
    </SettingsProvider>
  </StrictMode>,
);

registerWorkerInProduction();
void requestPersistentStorage();
