/**
 * Shared loss curve reading, Phase 4 Step 4.2.
 *
 * One helper for every plotted loss history in the labs, so the best
 * marker and the plain English status line mean the same thing
 * everywhere. The history is the exact array the caller plotted, in
 * order, and firstStep is the step number of its first entry: model
 * labs record the loss after each step, so their history starts at
 * step 1, while epoch and degree histories include step 0. Nothing
 * here recomputes a model loss, it only reads the plotted values.
 *
 * Status thresholds, on the relative change of the last step:
 * more than 1 percent better is falling well, 0.1 to 1 percent
 * better is falling slowly, within 0.1 percent either way has
 * stopped improving, and more than 0.1 percent worse is diverging.
 * The 0.1 percent band matches the stalled threshold the gradient
 * labs already used, so a change too small to see on the chart is
 * never sold as progress or as divergence. A single point cannot
 * show a trend, and reaching exactly zero is reported as converged
 * because a loss cannot fall below zero.
 */

export interface LossPoint {
  index: number;
  step: number;
  value: number;
}

/**
 * The lowest value in the current history and the step it first
 * happened at. Null when the history is empty, so a reset run has
 * no stale best marker.
 */
export function bestLossPoint(
  lossHistory: number[],
  firstStep: number = 1,
): LossPoint | null {
  let best: LossPoint | null = null;
  lossHistory.forEach((value, index) => {
    if (best === null || value < best.value) {
      best = { index, step: firstStep + index, value };
    }
  });
  return best;
}

export type LossCurveStatusKind =
  | "none"
  | "one"
  | "falling"
  | "stalled"
  | "diverging"
  | "converged";

export interface LossCurveStatus {
  kind: LossCurveStatusKind;
  text: string;
}

export interface LossCurveStatusOptions {
  /** Name of the plotted value, for example MSE or WCSS. */
  lossLabel?: string;
  /** Name of one x step, for example step, epoch, or degree. */
  stepLabel?: string;
  /** Step number of the first history entry. */
  firstStep?: number;
  /** Decimal places for values in the text. */
  decimals?: number;
  /**
   * Honest wording overrides when the default trend words would
   * mislead, for example test error rising again as a model
   * overfits, or a running total settling as more sets arrive.
   * The kind stays the same so callers can style it the same way.
   */
  phrases?: {
    falling?: string;
    slowly?: string;
    stalled?: string;
    rising?: string;
  };
}

const STALLED_BAND = 0.001;
const FALLING_WELL_BAND = 0.01;

/** Describe a plotted loss history in plain English. */
export function describeLossCurveStatus(
  lossHistory: number[],
  options: LossCurveStatusOptions = {},
): LossCurveStatus {
  const lossLabel = options.lossLabel ?? "Loss";
  const stepLabel = options.stepLabel ?? "step";
  const firstStep = options.firstStep ?? 1;
  const decimals = options.decimals ?? 4;
  const fmt = (value: number) => value.toFixed(decimals);
  const lastIndex = lossHistory.length - 1;
  const lastStep = firstStep + lastIndex;

  if (lossHistory.length === 0) {
    return {
      kind: "none",
      text: `No ${lossLabel} history yet. Run the first ${stepLabel} to start the curve.`,
    };
  }
  const last = lossHistory[lastIndex];
  if (lossHistory.length === 1) {
    return {
      kind: "one",
      text: `Only one ${stepLabel} so far: ${lossLabel} is ${fmt(last)} at ${stepLabel} ${lastStep}. One point cannot show a trend yet.`,
    };
  }
  const previous = lossHistory[lastIndex - 1];
  const previousStep = lastStep - 1;
  const move = `from ${fmt(previous)} at ${stepLabel} ${previousStep} to ${fmt(last)} at ${stepLabel} ${lastStep}`;

  if (last === 0) {
    return {
      kind: "converged",
      text: `${lossLabel} has reached zero at ${stepLabel} ${lastStep}, so it cannot fall further.`,
    };
  }
  if (previous === 0) {
    return {
      kind: "diverging",
      text: `${lossLabel} ${options.phrases?.rising ?? "is diverging"}: it rose ${move}.`,
    };
  }
  const relativeChange = (last - previous) / Math.abs(previous);
  if (relativeChange < -FALLING_WELL_BAND) {
    return {
      kind: "falling",
      text: `${lossLabel} ${options.phrases?.falling ?? "is falling well"}: down ${move}.`,
    };
  }
  if (relativeChange < -STALLED_BAND) {
    return {
      kind: "falling",
      text: `${lossLabel} ${options.phrases?.slowly ?? "is falling slowly"}: down ${move}.`,
    };
  }
  if (relativeChange <= STALLED_BAND) {
    return {
      kind: "stalled",
      text: `${lossLabel} ${options.phrases?.stalled ?? "has stopped improving"}: it is staying near ${fmt(last)} at ${stepLabel} ${lastStep}.`,
    };
  }
  return {
    kind: "diverging",
    text: `${lossLabel} ${options.phrases?.rising ?? "is diverging"}: it rose ${move}.`,
  };
}
