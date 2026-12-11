/**
 * Cost function explorer data, Phase 4 Step 4.3.
 *
 * One shared builder for the Linear Regression and Logistic
 * Regression Train steps. Each parameter gets a one dimensional
 * slice through the cost surface: that parameter varies while the
 * other stays fixed at its trained value. Every loss on a slice
 * comes from the shared model module loss() on the current points,
 * so the curve can never disagree with training or the challenges.
 *
 * The best marker is honest about what it is. For linear slices it
 * is the exact minimum of that slice, and the note gives the joint
 * least squares line computed from the points. For logistic slices
 * it is the lowest point found by a grid search over the shown
 * range, labelled as a grid result. When the points separate
 * perfectly, log loss has no finite minimum, and the note says so
 * instead of naming a false optimum.
 */

import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

export interface CostPoint {
  x: number;
  y: number;
}

export interface CostSliceBest {
  value: number;
  loss: number;
  /** Honest wording for what this best point is. */
  label: string;
}

export interface CostSliceParameter {
  id: string;
  label: string;
  symbol: string;
  current: number;
  min: number;
  max: number;
  lossAt: (value: number) => number;
  best: CostSliceBest | null;
}

export interface CostExplorerData {
  title: string;
  lossLabel: string;
  currentLoss: number;
  currentSummary: string;
  explanation: string[];
  note: string;
  parameters: CostSliceParameter[];
}

export interface CostSample {
  value: number;
  loss: number;
}

/** Evenly spaced samples of one slice, endpoints included. */
export function sampleCostSlice(
  lossAt: (value: number) => number,
  min: number,
  max: number,
  count = 25,
): CostSample[] {
  const samples: CostSample[] = [];
  for (let index = 0; index < count; index += 1) {
    const value = min + ((max - min) * index) / (count - 1);
    samples.push({ value, loss: lossAt(value) });
  }
  return samples;
}

/** The lowest loss on a fine grid over a range. A grid result only. */
export function gridBestOnSlice(
  lossAt: (value: number) => number,
  min: number,
  max: number,
  steps = 80,
): { value: number; loss: number } {
  let bestValue = min;
  let bestLoss = lossAt(min);
  for (let index = 1; index <= steps; index += 1) {
    const value = min + ((max - min) * index) / steps;
    const loss = lossAt(value);
    if (loss < bestLoss) {
      bestValue = value;
      bestLoss = loss;
    }
  }
  return { value: bestValue, loss: bestLoss };
}

/**
 * The exact least squares line for the points, or null when every
 * x is the same and no single slope is best.
 */
export function leastSquaresLine(
  points: readonly CostPoint[],
): { slope: number; intercept: number; loss: number } | null {
  if (points.length === 0) {
    return null;
  }
  const meanX =
    points.reduce((total, point) => total + point.x, 0) / points.length;
  const meanY =
    points.reduce((total, point) => total + point.y, 0) / points.length;
  let numerator = 0;
  let denominator = 0;
  for (const point of points) {
    numerator += (point.x - meanX) * (point.y - meanY);
    denominator += (point.x - meanX) ** 2;
  }
  if (denominator === 0) {
    return null;
  }
  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  const loss = linearRegression.loss(
    createLinearRegressionState({ slope, intercept }),
    dataset,
  );
  return { slope, intercept, loss };
}

/** True when one x threshold separates the two classes perfectly. */
export function isSeparableByX(points: readonly CostPoint[]): boolean {
  const zeros = points.filter((point) => point.y === 0).map((p) => p.x);
  const ones = points.filter((point) => point.y === 1).map((p) => p.x);
  if (zeros.length === 0 || ones.length === 0) {
    return true;
  }
  return (
    Math.max(...zeros) < Math.min(...ones) ||
    Math.max(...ones) < Math.min(...zeros)
  );
}

function sliceRange(
  center: number,
  halfWidth: number,
  current: number,
): { min: number; max: number } {
  return {
    min: Math.min(center - halfWidth, current),
    max: Math.max(center + halfWidth, current),
  };
}

function explanation(lossLabel: string): string[] {
  return [
    "This curve changes one value at a time.",
    "The other value stays fixed at its trained value.",
    `Training moves downhill toward lower ${lossLabel}.`,
  ];
}

export function linearCostExplorer(
  points: readonly CostPoint[],
  slope: number,
  intercept: number,
): CostExplorerData {
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  const lossAt = (m: number, c: number) =>
    points.length === 0
      ? 0
      : linearRegression.loss(
          createLinearRegressionState({ slope: m, intercept: c }),
          dataset,
        );
  const currentLoss = lossAt(slope, intercept);

  // Exact slice minima. Holding c fixed, the best m solves
  // sum(x * (y - c)) / sum(x * x). Holding m fixed, the best c is
  // the mean of (y - m * x).
  const sumXX = points.reduce((total, point) => total + point.x ** 2, 0);
  const bestSlope =
    sumXX === 0
      ? null
      : points.reduce(
          (total, point) => total + point.x * (point.y - intercept),
          0,
        ) / sumXX;
  const bestIntercept =
    points.length === 0
      ? null
      : points.reduce(
          (total, point) => total + (point.y - slope * point.x),
          0,
        ) / points.length;

  const slopeRange = sliceRange(bestSlope ?? slope, 1.25, slope);
  const interceptRange = sliceRange(bestIntercept ?? intercept, 3, intercept);
  const joint = leastSquaresLine(points);

  return {
    title: "Cost function explorer",
    lossLabel: "MSE",
    currentLoss,
    currentSummary:
      `You are here: m = ${slope.toFixed(2)}, ` +
      `c = ${intercept.toFixed(2)}, MSE = ${currentLoss.toFixed(4)}.`,
    explanation: explanation("MSE"),
    note:
      joint === null
        ? "Every point has the same x value. Many lines then fit equally well, so there is no single best line."
        : `Best possible line for these points: m = ${joint.slope.toFixed(2)}, c = ${joint.intercept.toFixed(2)}, MSE = ${joint.loss.toFixed(4)}. This is the least squares line.`,
    parameters: [
      {
        id: "slope",
        label: "Slope",
        symbol: "m",
        current: slope,
        ...slopeRange,
        lossAt: (value) => lossAt(value, intercept),
        best:
          bestSlope === null
            ? null
            : {
                value: bestSlope,
                loss: lossAt(bestSlope, intercept),
                label: "Lowest on this slice",
              },
      },
      {
        id: "intercept",
        label: "Intercept",
        symbol: "c",
        current: intercept,
        ...interceptRange,
        lossAt: (value) => lossAt(slope, value),
        best:
          bestIntercept === null
            ? null
            : {
                value: bestIntercept,
                loss: lossAt(slope, bestIntercept),
                label: "Lowest on this slice",
              },
      },
    ],
  };
}

export function logisticCostExplorer(
  points: readonly CostPoint[],
  weight: number,
  bias: number,
): CostExplorerData {
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  const lossAt = (w: number, b: number) =>
    points.length === 0
      ? 0
      : logisticRegression.loss(
          createLogisticRegressionState({ weight: w, bias: b }),
          dataset,
        );
  const currentLoss = lossAt(weight, bias);

  // The slice best is a grid search result over the shown range,
  // never a claimed exact optimum. The shown range centres on the
  // current value, so the window follows the learner as training
  // moves the boundary.
  function gridParameter(
    id: string,
    label: string,
    symbol: string,
    current: number,
    halfWidth: number,
    sliceLoss: (value: number) => number,
  ): CostSliceParameter {
    const range = sliceRange(current, halfWidth, current);
    const best = gridBestOnSlice(sliceLoss, range.min, range.max);
    return {
      id,
      label,
      symbol,
      current,
      ...range,
      lossAt: sliceLoss,
      best: {
        value: best.value,
        loss: best.loss,
        label: "Lowest in shown range (grid search)",
      },
    };
  }

  const separable = isSeparableByX(points);
  return {
    title: "Cost function explorer",
    lossLabel: "log loss",
    currentLoss,
    currentSummary:
      `You are here: w = ${weight.toFixed(2)}, ` +
      `b = ${bias.toFixed(2)}, log loss = ${currentLoss.toFixed(4)}.`,
    explanation: explanation("log loss"),
    note: separable
      ? "These points can be separated perfectly. Log loss keeps falling as the boundary gets sharper, so there is no finite best weight and bias."
      : "The green ring is only the lowest point found on this slice. It is not a claim about the exact best boundary.",
    parameters: [
      gridParameter("weight", "Weight", "w", weight, 2.5, (value) =>
        lossAt(value, bias),
      ),
      gridParameter("bias", "Bias", "b", bias, 5, (value) =>
        lossAt(weight, value),
      ),
    ],
  };
}
