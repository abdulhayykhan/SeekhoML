/**
 * Samjho live numbers for Logistic Regression, Phase 3.
 *
 * Pure maths for the Samjho panel of the logistic lab. Every number
 * comes from the same shared state and the same model module as Khelo
 * and Train: probabilities and the log loss come from
 * logisticRegression, and the gradients and the one-step preview come
 * from its trainStep. Nothing here re-implements the model maths, so
 * the table, the log loss total, the gradients, and the preview can
 * never disagree with the other panels.
 */

import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

/** One row of the per-point breakdown table. */
export interface LogisticSamjhoPointRow {
  x: number;
  y: number;
  score: number;
  probability: number;
  predictedClass: number;
  logLoss: number;
}

/** Every live number the Samjho panel shows for one boundary. */
export interface LogisticSamjhoNumbers {
  rows: LogisticSamjhoPointRow[];
  logLossTotal: number;
  logLoss: number;
  gradientWeight: number;
  gradientBias: number;
  nextWeight: number;
  nextBias: number;
  accuracy: number;
}

/**
 * Build the per-point breakdown, the log loss total, the gradients,
 * and the one-step preview for the given points and boundary, at the
 * given threshold. The one-step preview is the w and b after one
 * gradient descent step at the given learning rate. With no points
 * there is nothing to average, so every number is 0 and the preview
 * keeps the current w and b.
 */
export function computeLogisticSamjhoNumbers(
  points: { x: number; y: number }[],
  weight: number,
  bias: number,
  learningRate: number,
  threshold = 0.5,
): LogisticSamjhoNumbers {
  if (points.length === 0) {
    return {
      rows: [],
      logLossTotal: 0,
      logLoss: 0,
      gradientWeight: 0,
      gradientBias: 0,
      nextWeight: weight,
      nextBias: bias,
      accuracy: 0,
    };
  }
  const state = createLogisticRegressionState({ weight, bias });
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  const rows: LogisticSamjhoPointRow[] = points.map((point) => {
    const probability = logisticRegression.predict(state, [point.x]);
    const score = weight * point.x + bias;
    const clamped = Math.min(1 - 1e-15, Math.max(1e-15, probability));
    const logLoss =
      -(point.y * Math.log(clamped) +
        (1 - point.y) * Math.log(1 - clamped));
    return {
      x: point.x,
      y: point.y,
      score,
      probability,
      predictedClass: probability >= threshold ? 1 : 0,
      logLoss,
    };
  });
  const logLossTotal = rows.reduce((sum, row) => sum + row.logLoss, 0);
  const logLoss = logisticRegression.loss(state, dataset);
  const step = logisticRegression.trainStep(state, dataset, { learningRate });
  const correct = rows.filter((row) => row.predictedClass === row.y).length;
  return {
    rows,
    logLossTotal,
    logLoss,
    gradientWeight: step.gradients?.weight ?? 0,
    gradientBias: step.gradients?.bias ?? 0,
    nextWeight: step.state.parameters.weight,
    nextBias: step.state.parameters.bias,
    accuracy: correct / rows.length,
  };
}
