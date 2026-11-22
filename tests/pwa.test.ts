import { describe, expect, it, vi } from "vitest";
import {
  type WorkerRegistrar,
  appUpdate,
  dismissNotice,
  installUpdate,
  startServiceWorker,
  UPDATE_CHECK_INTERVAL_MS,
} from "../src/pwa/appUpdate";
import { requestPersistentStorage } from "../src/pwa/persistentStorage";

describe("requestPersistentStorage", () => {
  it("asks the browser to keep the data, and says whether it will", async () => {
    const storage = { persisted: async () => false, persist: vi.fn(async () => true) };
    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });

  it("does not ask again when the data is already protected", async () => {
    const storage = { persisted: async () => true, persist: vi.fn(async () => true) };
    expect(await requestPersistentStorage(storage)).toBe(true);
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it("reports a refusal, and survives a browser without the feature or one that throws", async () => {
    expect(
      await requestPersistentStorage({ persisted: async () => false, persist: async () => false }),
    ).toBe(false);
    expect(await requestPersistentStorage(undefined as never)).toBe(false);
    const broken = {
      persisted: async () => {
        throw new Error("no");
      },
      persist: async () => true,
    };
    expect(await requestPersistentStorage(broken)).toBe(false);
  });
});

describe("service worker progress", () => {
  const register = (reload = vi.fn(async () => undefined)) => {
    let callbacks: Parameters<WorkerRegistrar>[0] | undefined;
    const registrar: WorkerRegistrar = (given) => {
      callbacks = given;
      return reload;
    };
    startServiceWorker(registrar);
    return { callbacks: () => callbacks!, reload };
  };

  it("tells the user the app works offline, and that a newer version is waiting", () => {
    const { callbacks } = register();
    callbacks().onOfflineReady();
    expect(appUpdate.get()).toBe("offline-ready");
    callbacks().onNeedRefresh();
    expect(appUpdate.get()).toBe("update-ready");
    dismissNotice();
    expect(appUpdate.get()).toBe("idle");
  });

  it("switches to the waiting version and reloads when the user agrees", async () => {
    const { reload } = register();
    await installUpdate();
    expect(reload).toHaveBeenCalledWith(true);
  });

  it("looks for a new version every hour while the page stays open", () => {
    vi.useFakeTimers();
    const update = vi.fn(async () => undefined);
    const { callbacks } = register();
    callbacks().onRegisteredSW("/sw.js", { update });
    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL_MS * 2);
    expect(update).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
