import { registerSW } from "virtual:pwa-register";
import { startServiceWorker } from "./appUpdate";

/** Turns on offline support in the built app. In development there is no service worker, so stale caches never get in the way. */
export function registerWorkerInProduction(): void {
  if (import.meta.env.PROD) startServiceWorker(registerSW);
}
