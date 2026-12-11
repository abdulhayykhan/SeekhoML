/**
 * History strip, Phase 4 Step 4.5.
 *
 * One shared row shape and formatting rule for every Train lab that
 * has a real step history. Callers pass rows built from the exact
 * state their lab already shows: recorded gradient steps for Linear
 * and Logistic Regression, the voting walkthrough for KNN, the split
 * walkthrough for Decision Tree, the Lloyd walkthrough for K-Means,
 * and the degree, training set, and epoch histories in Foundations.
 * Nothing here recomputes a model, so a row can never disagree with
 * the chart, the status line, or the trained state beside it.
 *
 * Five rows is the window: enough to see a trend and the exact
 * change each recent step made, short enough to read on a phone
 * without a long scroll. The table itself scrolls sideways inside a
 * keyboard focusable region when a narrow screen needs it. The
 * first shown row keeps its change against the step before it, even
 * when that step has scrolled out of the window, because callers
 * build the full row list and only the display is windowed.
 */

import type { KmeansTrainStep } from "./train-kmeans";

/** Rows shown at once. See the file header for the reason. */
export const HISTORY_STRIP_LIMIT = 5;

/** One step of a run, ready to render. */
export interface HistoryRow {
  step: number;
  /** Key parameters or their honest equivalent, after the step. */
  parameters: string;
  /** How those parameters changed in this step. */
  parameterChange: string;
  /** Loss after the step, or its labelled equivalent. Null if none. */
  loss: number | null;
  /** Loss minus the loss before this step. Null for a first row. */
  lossChange: number | null;
}

/**
 * The one number format for every history strip: four decimals, a
 * sign only on changes, no negative zero, and exponential form for
 * values too large for four decimals to stay readable, which is
 * what a diverged run produces.
 */
export function formatHistoryNumber(
  value: number,
  decimals = 4,
  signed = false,
): string {
  if (!Number.isFinite(value)) {
    return value > 0 ? "infinity" : "-infinity";
  }
  const rounded = Number(value.toFixed(decimals));
  if (rounded === 0) {
    return (0).toFixed(decimals);
  }
  const body =
    Math.abs(rounded) >= 10000
      ? rounded.toExponential(decimals)
      : rounded.toFixed(decimals);
  return signed && rounded > 0 ? `+${body}` : body;
}

/** The last HISTORY_STRIP_LIMIT rows of a full row list. */
export function lastHistoryRows(rows: HistoryRow[]): HistoryRow[] {
  return rows.slice(-HISTORY_STRIP_LIMIT);
}

/** One recorded gradient step, exactly as trainStep produced it. */
export interface GradientHistoryEntry {
  step: number;
  before: [number, number];
  after: [number, number];
  lossBefore: number;
  lossAfter: number;
}

/**
 * Rows for a gradient lab. The entries are recorded when each step
 * runs, including every step inside Jump to End, so the strip is
 * the run itself, not a replay. A diverged step is kept as the last
 * row with a positive loss change, which is the honest record.
 */
const gradientRowCache = new WeakMap<
  GradientHistoryEntry,
  Map<string, HistoryRow>
>();

export function gradientHistoryRows(
  entries: GradientHistoryEntry[],
  labels: [string, string],
): HistoryRow[] {
  // Only the shown window is formatted. Each row carries its own
  // lossBefore, so windowing here loses no delta. Formatted rows
  // are cached per recorded entry, so a new step only formats and
  // re-renders the new row instead of the whole strip.
  const labelKey = labels.join("|");
  return entries.slice(-HISTORY_STRIP_LIMIT).map((entry) => {
    const cached = gradientRowCache.get(entry)?.get(labelKey);
    if (cached) {
      return cached;
    }
    const row: HistoryRow = {
    step: entry.step,
    parameters: labels
      .map(
        (label, index) =>
          `${label} ${formatHistoryNumber(entry.before[index])} to ${formatHistoryNumber(entry.after[index])}`,
      )
      .join(", "),
    parameterChange: labels
      .map(
        (label, index) =>
          `${label} ${formatHistoryNumber(entry.after[index] - entry.before[index], 4, true)}`,
      )
      .join(", "),
    loss: entry.lossAfter,
      lossChange: entry.lossAfter - entry.lossBefore,
    };
    const byLabel = gradientRowCache.get(entry) ?? new Map();
    byLabel.set(labelKey, row);
    gradientRowCache.set(entry, byLabel);
    return row;
  });
}

/**
 * Rows for K-Means from the Lloyd walkthrough the lab already
 * shows, sliced to the steps that have run. Centroids are the
 * parameters, WCSS is the loss, and the confirming step where
 * nothing moves is labelled converged with a zero change.
 */
export function kmeansHistoryRows(steps: KmeansTrainStep[]): HistoryRow[] {
  return steps.slice(-HISTORY_STRIP_LIMIT).map((step) => ({
    step: step.step,
    parameters:
      step.centroidsAfter
        .map(
          (centroid, index) =>
            `C${index + 1} (${centroid.map((value) => formatHistoryNumber(value)).join(", ")})`,
        )
        .join(", ") +
      `, cluster sizes ${step.clusterSizes.join(" and ")}` +
      (step.converged ? ", converged" : ""),
    parameterChange: step.centroidsAfter
      .map((centroid, index) => {
        const before = step.centroidsBefore[index] ?? centroid;
        return `C${index + 1} (${centroid
          .map((value, axis) =>
            formatHistoryNumber(value - (before[axis] ?? value), 4, true),
          )
          .join(", ")})`;
      })
      .join(", "),
    loss: step.wcssAfter,
    lossChange: step.wcssAfter - step.wcssBefore,
  }));
}
