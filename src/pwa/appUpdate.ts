import { Signal } from "../shared/Signal";

/** What the user should be told about the installed app: nothing, that it works offline now, or that a newer version waits. */
export type AppUpdateState = "idle" | "offline-ready" | "update-ready";

export const appUpdate = new Signal<AppUpdateState>("idle");

/** How the page is told about the service worker's progress. */
export interface WorkerRegistrar {
  (callbacks: {
    onNeedRefresh: () => void;
    onOfflineReady: () => void;
    onRegisteredSW: (
      url: string,
      registration: { update: () => Promise<unknown> } | undefined,
    ) => void;
  }): (reloadPage?: boolean) => Promise<void>;
}

/** A browser only looks for a new version when the page is opened, so a page left open checks hourly. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

let reloadWithUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null;

/** Registers the service worker, with the function the build tool provides, and reports its progress to `appUpdate`. */
export function startServiceWorker(register: WorkerRegistrar): void {
  reloadWithUpdate = register({
    onNeedRefresh: () => appUpdate.set("update-ready"),
    onOfflineReady: () => appUpdate.set("offline-ready"),
    onRegisteredSW: (_url, registration) => {
      if (registration) setInterval(() => void registration.update(), UPDATE_CHECK_INTERVAL_MS);
    },
  });
}

/** Switches to the waiting version and reloads the page. */
export const installUpdate = (): Promise<void> => reloadWithUpdate?.(true) ?? Promise.resolve();

/** Hides the notice. */
export const dismissNotice = (): void => appUpdate.set("idle");
