/**
 * Ends a transaction that cannot continue, then reports why. Waiting for `done` first stops the
 * aborted transaction from raising a second, unhandled error.
 */
export async function failTransaction(
  tx: { done: Promise<unknown> },
  message: string,
): Promise<never> {
  await tx.done.catch(() => undefined);
  throw new Error(message);
}
