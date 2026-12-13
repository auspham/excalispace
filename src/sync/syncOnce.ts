import { EMPTY_LIBRARY, type LibraryDocument } from "./libraryDocument";
import type { LocalPort } from "./LocalPort";
import { mergeLibrary } from "./mergeLibrary";
import type { MergeEnv } from "./mergeDrawing";
import { settleIdenticalScenes } from "./settleScenes";
import { planPush } from "./planPush";
import { fetchPulls } from "./pullFetch";
import { parseLibrary, readRemoteLibrary, serializeLibrary } from "./remoteLibrary";
import type { RemoteStore } from "./RemoteStore";

export interface SyncDeps {
  remote: RemoteStore;
  local: LocalPort;
  env: () => MergeEnv;
}

/** The library the two sides last agreed on, or an empty one the first time. */
async function baseLibrary(local: LocalPort): Promise<LibraryDocument> {
  const head = await local.head();
  return head ? parseLibrary(head.library) : EMPTY_LIBRARY;
}

/**
 * One round of syncing: read the remote, merge it with the local library, bring the local library
 * up to date, then upload what the remote lacks in a single commit. Throws `HeadMovedError` if
 * another device committed first, and the caller runs it again. Returns the ids of drawings
 * changed locally by the remote, so an open editor can reload.
 */
export async function syncOnce({ remote, local, env }: SyncDeps): Promise<string[]> {
  const head = await remote.readHead();
  const remoteLibrary = head ? await readRemoteLibrary(remote, head) : null;
  const settled = await settleIdenticalScenes(
    await local.document(),
    remoteLibrary ?? EMPTY_LIBRARY,
    local,
  );
  const merge = mergeLibrary(
    await baseLibrary(local),
    settled.document,
    remoteLibrary ?? EMPTY_LIBRARY,
    env(),
  );
  const pulls = head ? await fetchPulls(remote, head, merge, local) : [];
  await local.apply(merge, pulls);
  await local.markSettled(settled.receipts);
  const plan = await planPush({
    merged: merge.document,
    remote: remoteLibrary ?? EMPTY_LIBRARY,
    remoteHasLibrary: remoteLibrary !== null,
    readScene: local.readScene,
  });
  if (!plan) {
    if (head) await local.setHead({ commit: head, library: serializeLibrary(merge.document) });
    return merge.pullScenes;
  }
  const commit = await remote.commit({ baseCommit: head, ...plan.change });
  await local.finishPush(plan.receipts);
  await local.setHead({ commit, library: serializeLibrary(plan.document) });
  return merge.pullScenes;
}
