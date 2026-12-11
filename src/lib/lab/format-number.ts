/**
 * Shared number formatting, audit group 5 (B18).
 *
 * Integers such as K, depth, and epoch show as integers, never
 * "3.00". Other values are rounded and trimmed, so a raw float
 * such as 0.30000000000000004 never reaches the learner.
 */
export function formatNumber(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  const rounded = Number(value.toFixed(maxDecimals));
  return String(rounded);
}

/** "1 step" or "2 steps", with the count included. */
export function stepCountLabel(count: number): string {
  return `${count} ${count === 1 ? "step" : "steps"}`;
}
