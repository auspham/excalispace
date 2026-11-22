import { useSyncExternalStore } from "react";
import { appUpdate, dismissNotice, installUpdate } from "../../pwa/appUpdate";

/** A small note when the app can work offline for the first time, or when a newer version is ready to load. */
export function UpdateNotice() {
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.get);
  if (state === "idle") return null;

  return (
    <div className="update-notice" role="status" aria-live="polite">
      <span>{state === "update-ready" ? "A new version is ready." : "Ready to work offline."}</span>
      {state === "update-ready" && (
        <button type="button" className="button primary" onClick={() => void installUpdate()}>
          Reload
        </button>
      )}
      <button type="button" className="button" onClick={dismissNotice}>
        {state === "update-ready" ? "Later" : "OK"}
      </button>
    </div>
  );
}
