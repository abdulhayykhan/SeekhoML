/**
 * Samjho live numbers, Phase 2 Step 2.4.
 *
 * Pure maths for the Samjho panel of the Linear Regression lab. Every
 * number comes from the same shared state and the same model module as
 * Khelo and Train: predictions and the MSE come from linearRegression,
 * and the gradients and the one-step preview come from its trainStep.
 * Nothing here re-implements the model maths, so the table, the MSE
 * total, the gradients, and the preview can never disagree with the
 * other panels.
 */

import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

/** One row of the per-point breakdown table. */
export interface SamjhoPointRow {
  x: number;
  y: number;
  prediction: number;
  error: number;
  squaredError: number;
}

/** Every live number the Samjho panel shows for one line. */
export interface SamjhoNumbers {
  rows: SamjhoPointRow[];
  squaredErrorTotal: number;
  mse: number;
  gradientSlope: number;
  gradientIntercept: number;
  nextSlope: number;
  nextIntercept: number;
}

/**
 * Build the per-point breakdown, the MSE total, the gradients, and the
 * one-step preview for the given points and line. The one-step preview
 * is the m and c after one gradient descent step at the given learning
 * rate. With no points there is nothing to average, so every number is
 * 0 and the preview keeps the current m and c.
 */
export function computeSamjhoNumbers(
  points: { x: number; y: number }[],
  slope: number,
  intercept: number,
  learningRate: number,
): SamjhoNumbers {
  if (points.length === 0) {
    return {
      rows: [],
      squaredErrorTotal: 0,
      mse: 0,
      gradientSlope: 0,
      gradientIntercept: 0,
      nextSlope: slope,
      nextIntercept: intercept,
    };
  }
  const state = createLinearRegressionState({ slope, intercept });
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  const rows: SamjhoPointRow[] = points.map((point) => {
    const prediction = linearRegression.predict(state, [point.x]);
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
  const mse = linearRegression.loss(state, dataset);
  const step = linearRegression.trainStep(state, dataset, { learningRate });
  return {
    rows,
    squaredErrorTotal,
    mse,
    gradientSlope: step.gradients?.slope ?? 0,
    gradientIntercept: step.gradients?.intercept ?? 0,
    nextSlope: step.state.parameters.slope,
    nextIntercept: step.state.parameters.intercept,
  };
}
