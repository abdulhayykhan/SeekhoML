/**
 * Train Karo live numbers for Logistic Regression, Phase 3.
 *
 * Pure maths for the Train panel of the logistic lab. Every number
 * comes from the same shared state and the same model module as Khelo
 * and Samjho: the forward pass probabilities come from
 * logisticRegression.predict, the loss and the gradients come from
 * its trainStep result, and the update is the new state that
 * trainStep returns. Nothing here re-implements the model maths, so
 * the mechanics view, the loss status, and the chart can never
 * disagree.
 *
 * The result uses the shared TrainMechanics shape from
 * src/lib/lab/train.ts, with the logistic meanings filled in: the
 * slope field holds w, the intercept field holds b, each row
 * prediction is the probability p, each row error is p - y, and each
 * row squared error is that point log loss term, so the total is the
 * sum of the log loss terms and its mean is the log loss. The
 * TrainMechanics component renders those fields with logistic labels
 * when it is given variant "logistic".
 */

import {
  logisticRegression,
  type LogisticRegressionParameters,
  type LogisticRegressionState,
} from "@/lib/models/logistic";
import type { TrainMechanics } from "./train";
import type { TrainStepResult } from "@/lib/models/types";

/**
 * Build the mechanics of one completed gradient descent step from the
 * state before the step and the trainStep result. The rows are the
 * forward pass probabilities from the boundary before the step.
 */
export function computeLogisticTrainMechanics(
  before: LogisticRegressionState,
  result: TrainStepResult<LogisticRegressionParameters>,
  points: { x: number; y: number }[],
  learningRate: number,
): TrainMechanics {
  const rows: TrainMechanics["rows"] = points.map((point) => {
    const probability = logisticRegression.predict(before, [point.x]);
    const clamped = Math.min(1 - 1e-15, Math.max(1e-15, probability));
    const logLoss =
      -(point.y * Math.log(clamped) +
        (1 - point.y) * Math.log(1 - clamped));
    return {
      x: point.x,
      y: point.y,
      prediction: probability,
      error: probability - point.y,
      squaredError: logLoss,
    };
  });
  const squaredErrorTotal = rows.reduce(
    (sum, row) => sum + row.squaredError,
    0,
  );
  return {
    step: result.state.step,
    beforeSlope: before.parameters.weight,
    beforeIntercept: before.parameters.bias,
    rows,
    squaredErrorTotal,
    lossBefore: result.previousLoss,
    gradientSlope: result.gradients?.weight ?? 0,
    gradientIntercept: result.gradients?.bias ?? 0,
    learningRate,
    nextSlope: result.state.parameters.weight,
    nextIntercept: result.state.parameters.bias,
    lossAfter: result.loss,
  };
}
