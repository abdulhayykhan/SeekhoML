/**
 * Dekho animation maths for Logistic Regression, Phase 3.
 *
 * Pure helpers for the Dekho player of the logistic lab. They return
 * the same DekhoVisualState shape as the linear Dekho helpers in
 * src/lib/lab/dekho.ts, so the shared DekhoPlayer can render them,
 * but the numbers are logistic: the line is the weight and bias of
 * the sigmoid, stored as slope w and intercept b, and the loss in
 * the state is the log loss, not the MSE.
 *
 * The first boundary is w = 1, b = -2, a sigmoid that crosses p = 0.5
 * at x = 2 and gives log loss 0.3309 on the lab points. The fitted
 * boundary is w = 1, b = -3.5, which crosses p = 0.5 at x = 3.5 and
 * gives log loss 0.196. The shrink stage moves the boundary a little
 * at a time from the first boundary to the fitted one.
 */

import {
  createLogisticRegressionState,
  logisticRegression,
  sigmoid,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";
import {
  SHRINK_STEPS,
  interpolateLine,
  type DekhoLine,
  type DekhoPoint,
  type DekhoVisualState,
} from "./dekho";

export { SHRINK_STEPS };

/** The first boundary the player draws: w = 1, b = -2, boundary x = 2. */
export const FIRST_BOUNDARY: DekhoLine = { slope: 1, intercept: -2 };

/** The fitted boundary: w = 1, b = -3.5, boundary x = 3.5. */
export const FITTED_BOUNDARY: DekhoLine = { slope: 1, intercept: -3.5 };

/** The sigmoid curve for a boundary, for the DekhoPlayer curve prop. */
export function sigmoidCurve(line: DekhoLine): (x: number) => number {
  return (x: number) => sigmoid(line.slope * x + line.intercept);
}

/** Format a boundary for the Dekho readout, with w, b, and boundary x. */
export function formatBoundary(line: DekhoLine): string {
  const boundary =
    line.slope === 0 ? "none" : (-line.intercept / line.slope).toFixed(2);
  return `w = ${line.slope.toFixed(2)}, b = ${line.intercept.toFixed(2)}, boundary x = ${boundary}`;
}

function toDataset(points: DekhoPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x], y: point.y }));
}

/**
 * Log loss of a boundary on the given points, computed with the same
 * loss function as the logistic model module.
 */
export function logLossForBoundary(
  points: DekhoPoint[],
  line: DekhoLine,
): number {
  const state = createLogisticRegressionState({
    weight: line.slope,
    bias: line.intercept,
  });
  return logisticRegression.loss(state, toDataset(points));
}

/**
 * What the player shows for one stage. shrinkProgress runs from 0 to 1
 * inside the errors-shrink stage and is ignored by the other stages.
 * An unknown stage id falls back to showing only the points.
 */
export function logisticDekhoVisualState(
  points: DekhoPoint[],
  stageId: string,
  shrinkProgress: number,
): DekhoVisualState {
  if (stageId === "first-line" || stageId === "errors") {
    return {
      showPoints: true,
      showLine: true,
      showErrors: stageId === "errors",
      line: FIRST_BOUNDARY,
      mse: logLossForBoundary(points, FIRST_BOUNDARY),
    };
  }
  if (stageId === "errors-shrink") {
    const line = interpolateLine(FIRST_BOUNDARY, FITTED_BOUNDARY, shrinkProgress);
    return {
      showPoints: true,
      showLine: true,
      showErrors: true,
      line,
      mse: logLossForBoundary(points, line),
    };
  }
  return {
    showPoints: true,
    showLine: false,
    showErrors: false,
    line: null,
    mse: null,
  };
}
