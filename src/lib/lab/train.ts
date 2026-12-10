/**
 * Train Karo live numbers, Phase 2 Step 2.5.
 *
 * Pure maths for the Train panel of the Linear Regression lab. Every
 * number comes from the same shared state and the same model module as
 * Khelo and Samjho: the forward pass predictions come from
 * linearRegression.predict, the loss and the gradients come from its
 * trainStep result, and the update is the new state that trainStep
 * returns. Nothing here re-implements the model maths, so the
 * mechanics view, the loss status, and the chart can never disagree.
 */

import {
  linearRegression,
  type LinearRegressionParameters,
  type LinearRegressionState,
} from "@/lib/models/linear";
import type { TrainStepResult } from "@/lib/models/types";

/** The most steps Play runs before it stops by itself. */
export const TRAIN_STEP_CAP = 100;

/** One row of the forward pass: the prediction and error for one point. */
export interface TrainMechanicsRow {
  x: number;
  y: number;
  prediction: number;
  error: number;
  squaredError: number;
}

/**
 * Every live number for one gradient descent step, in the order the
 * learner follows it: the forward pass from the line before the step,
 * the loss of that line, the gradients, then the parameter update to
 * the new line and its loss.
 */
export interface TrainMechanics {
  step: number;
  beforeSlope: number;
  beforeIntercept: number;
  rows: TrainMechanicsRow[];
  squaredErrorTotal: number;
  lossBefore: number;
  gradientSlope: number;
  gradientIntercept: number;
  learningRate: number;
  nextSlope: number;
  nextIntercept: number;
  lossAfter: number;
}

/**
 * Build the mechanics of one completed gradient descent step from the
 * state before the step and the trainStep result. The rows are the
 * forward pass predictions from the line before the step.
 */
export function computeTrainMechanics(
  before: LinearRegressionState,
  result: TrainStepResult<LinearRegressionParameters>,
  points: { x: number; y: number }[],
  learningRate: number,
): TrainMechanics {
  const rows: TrainMechanicsRow[] = points.map((point) => {
    const prediction = linearRegression.predict(before, [point.x]);
    const error = point.y - prediction;
    return {
      x: point.x,
      y: point.y,
      prediction,
      error,
      squaredError: error * error,
    };
  });
  const squaredErrorTotal = rows.reduce(
    (sum, row) => sum + row.squaredError,
    0,
  );
  return {
    step: result.state.step,
    beforeSlope: before.parameters.slope,
    beforeIntercept: before.parameters.intercept,
    rows,
    squaredErrorTotal,
    lossBefore: result.previousLoss,
    gradientSlope: result.gradients?.slope ?? 0,
    gradientIntercept: result.gradients?.intercept ?? 0,
    learningRate,
    nextSlope: result.state.parameters.slope,
    nextIntercept: result.state.parameters.intercept,
    lossAfter: result.loss,
  };
}

export type LossStatusKind = "none" | "falling" | "stalled" | "diverging";

/** A plain English read on how the loss is moving. */
export interface LossStatus {
  kind: LossStatusKind;
  text: string;
}

/**
 * Describe a loss history in plain English. The first entry is the
 * loss before training and the rest are the loss after each step, so a
 * history with fewer than two entries means no step has run yet. The
 * loss is diverging when the last step made it grow, stalled when the
 * last step improved it by less than 0.1 percent, and falling well
 * otherwise.
 */
export function describeLossStatus(lossHistory: number[]): LossStatus {
  if (lossHistory.length < 2) {
    return {
      kind: "none",
      text: "No training yet. Press Step or Play to run the first training step.",
    };
  }
  const first = lossHistory[0];
  const previous = lossHistory[lossHistory.length - 2];
  const last = lossHistory[lossHistory.length - 1];
  const steps = lossHistory.length - 1;
  if (last > previous) {
    return {
      kind: "diverging",
      text: `The loss is growing instead of shrinking: it went from ${previous.toFixed(2)} up to ${last.toFixed(2)}. The step overshot the best line, so training stopped.`,
    };
  }
  if (previous <= 0 || (previous - last) / previous < 0.001) {
    return {
      kind: "stalled",
      text: `The loss has stopped improving. It is staying near ${last.toFixed(2)}.`,
    };
  }
  return {
    kind: "falling",
    text: `Loss is falling well: from ${first.toFixed(2)} down to ${last.toFixed(2)} after ${steps} ${steps === 1 ? "step" : "steps"}.`,
  };
}
