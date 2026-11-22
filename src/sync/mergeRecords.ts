import type { DrawingRecord, FolderRecord, Tombstone } from "./libraryDocument";

type Changeable = { id: string; changedAt: number };

/** Whether `side` changed something since the last sync. A record missing from the base is new. */
export const changedSince = (side: Changeable, base: Changeable | undefined): boolean =>
  base === undefined || side.changedAt > base.changedAt;

/**
 * Two versions of one record: whichever changed most recently wins. On a tie the remote one wins,
 * so every device settles on the same answer.
 */
export const newerOf = <T extends Changeable>(local: T, remote: T): T =>
  local.changedAt > remote.changedAt ? local : remote;

/**
 * Both sides' deletions, keeping the earliest record of each. A deletion beats a record only when
 * the record was not changed after it.
 */
export const unionTombstones = (
  local: readonly Tombstone[],
  remote: readonly Tombstone[],
): Tombstone[] => {
  const byId = new Map<string, Tombstone>();
  for (const stone of [...remote, ...local]) {
    const known = byId.get(stone.id);
    if (!known || stone.removedAt < known.removedAt) byId.set(stone.id, stone);
  }
  return [...byId.values()];
};

/** Records that were not deleted for good after their last change. */
export const withoutDeleted = <T extends Changeable>(
  records: readonly T[],
  tombstones: readonly Tombstone[],
): T[] => {
  const removedAt = new Map(tombstones.map((stone) => [stone.id, stone.removedAt]));
  return records.filter((record) => (removedAt.get(record.id) ?? -Infinity) < record.changedAt);
};

/** Every id found in any of the lists. */
export const idsOf = (...lists: readonly (readonly Changeable[])[]): string[] => [
  ...new Set(lists.flatMap((list) => list.map((record) => record.id))),
];

export const byId = <T extends Changeable>(records: readonly T[]): Map<string, T> =>
  new Map(records.map((record) => [record.id, record]));

export type { DrawingRecord, FolderRecord };
