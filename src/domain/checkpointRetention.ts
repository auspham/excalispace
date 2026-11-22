const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The part of a version that retention needs: its id and when it was created. */
export interface RetentionCandidate {
  id: string;
  createdAt: number;
}

interface RetentionTier {
  /** A version belongs to the first tier whose limit is above its age. */
  maxAgeMs: number;
  /**
   * Within the tier, keep only the newest version of each time slot this long. `null` keeps all.
   */
  slotLengthMs: number | null;
}

/**
 * Newest history is kept in full and gets thinned out as it ages.
 * Anything older than the last tier is dropped.
 */
export const RETENTION_TIERS: readonly RetentionTier[] = [
  { maxAgeMs: HOUR, slotLengthMs: null },
  { maxAgeMs: DAY, slotLengthMs: 15 * MINUTE },
  { maxAgeMs: 30 * DAY, slotLengthMs: DAY },
];

const findTier = (ageMs: number): number =>
  RETENTION_TIERS.findIndex((tier) => ageMs < tier.maxAgeMs);

/**
 * Returns the ids of versions that should be deleted under `RETENTION_TIERS`.
 *
 * The newest version is always kept. Every other version is looked up by its age. Within a tier
 * that thins history, versions are grouped into time slots and only the newest one in each slot
 * survives, so a version in an already taken slot expires. Versions older than the last tier
 * expire outright. The result does not depend on the order of the input.
 */
export const selectExpiredCheckpoints = (
  candidates: readonly RetentionCandidate[],
  now: number,
): string[] => {
  const [newest, ...older] = [...candidates].sort((a, b) => b.createdAt - a.createdAt);
  if (!newest) return [];

  const takenSlots = new Set<string>();
  const expired: string[] = [];

  for (const checkpoint of older) {
    const tierIndex = findTier(now - checkpoint.createdAt);
    const tier = RETENTION_TIERS[tierIndex];

    if (!tier) {
      expired.push(checkpoint.id);
      continue;
    }
    if (tier.slotLengthMs === null) continue;

    const slot = `${tierIndex}/${Math.floor(checkpoint.createdAt / tier.slotLengthMs)}`;
    if (takenSlots.has(slot)) expired.push(checkpoint.id);
    else takenSlots.add(slot);
  }

  return expired;
};
