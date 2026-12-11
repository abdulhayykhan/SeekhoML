/**
 * Dekho animation maths, Phase 2 Step 2.2.
 *
 * Pure helpers for the Dekho player. The stage ids come from the model
 * content file, so the player never hardcodes a stage title or
 * description, but the visual meaning of each stage id lives here:
 * "points" shows only the points, "first-line" adds a first line that
 * misses most of them, "errors" adds the vertical error lines, and
 * "errors-shrink" moves the line a little at a time toward the best
 * fit so the error lines get shorter.
 *
 * The first line is y = x, slope 1 and intercept 0. The best fit is the
 * least squares line through the lab points. The mean squared error is
 * computed through the shared linear model module, so the Dekho MSE
 * uses exactly the same maths as the Khelo, Samjho, and Train steps.
 */

import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

export interface DekhoPoint {
  x: number;
  y: number;
}

export interface DekhoLine {
  slope: number;
  intercept: number;
}

/** The first line the player draws: y = x. It misses most points. */
export const FIRST_LINE: DekhoLine = { slope: 1, intercept: 0 };

/** How many small moves take the line from the first line to the fit. */
export const SHRINK_STEPS = 10;

export interface DekhoVisualState {
  showPoints: boolean;
  showLine: boolean;
  showErrors: boolean;
  line: DekhoLine | null;
  mse: number | null;
  /**
   * A query point with no class yet, for KNN: drawn as a diamond
   * and linked to its nearest neighbours. Absent for other models.
   */
  testPoint?: DekhoPoint | null;
  /** Indices of the training points linked to the test point. */
  linkIndices?: number[];
  /**
   * Centroids to draw, as amber crosses, for K-Means. Absent for
   * other models.
   */
  centroids?: DekhoPoint[];
  /**
   * Class of each point for this stage, when it differs from the
   * player prop, so K-Means can colour points by cluster only
   * once the centroids appear.
   */
  pointClasses?: readonly number[];
}

function toDataset(points: DekhoPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x], y: point.y }));
}

/**
 * Mean squared error of a line on the given points, computed with the
 * same loss function as the linear model module.
 */
export function meanSquaredErrorForLine(
  points: DekhoPoint[],
  line: DekhoLine,
): number {
  const state = createLinearRegressionState({
    slope: line.slope,
    intercept: line.intercept,
  });
  return linearRegression.loss(state, toDataset(points));
}

/**
 * Least squares line through the points, by the closed form fit. With
 * no spread in x there is no slope to fit, so the line is flat at the
 * mean of y.
 */
export function leastSquaresLine(points: DekhoPoint[]): DekhoLine {
  const n = points.length;
  if (n === 0) {
    return { slope: 0, intercept: 0 };
  }
  const meanX = points.reduce((total, point) => total + point.x, 0) / n;
  const meanY = points.reduce((total, point) => total + point.y, 0) / n;
  let numerator = 0;
  let denominator = 0;
  for (const point of points) {
    numerator += (point.x - meanX) * (point.y - meanY);
    denominator += (point.x - meanX) * (point.x - meanX);
  }
  if (denominator === 0) {
    return { slope: 0, intercept: meanY };
  }
  const slope = numerator / denominator;
  return { slope, intercept: meanY - slope * meanX };
}

/** Line part way between two lines, with progress from 0 to 1. */
export function interpolateLine(
  from: DekhoLine,
  to: DekhoLine,
  progress: number,
): DekhoLine {
  const clamped = Math.min(1, Math.max(0, progress));
  return {
    slope: from.slope + (to.slope - from.slope) * clamped,
    intercept: from.intercept + (to.intercept - from.intercept) * clamped,
  };
}

/**
 * What the player shows for one stage. shrinkProgress runs from 0 to 1
 * inside the errors-shrink stage and is ignored by the other stages.
 * An unknown stage id falls back to showing only the points.
 */
export function dekhoVisualState(
  points: DekhoPoint[],
  stageId: string,
  shrinkProgress: number,
): DekhoVisualState {
  const fitted = leastSquaresLine(points);
  if (stageId === "first-line" || stageId === "errors") {
    return {
      showPoints: true,
      showLine: true,
      showErrors: stageId === "errors",
      line: FIRST_LINE,
      mse: meanSquaredErrorForLine(points, FIRST_LINE),
    };
  }
  if (stageId === "errors-shrink") {
    const line = interpolateLine(FIRST_LINE, fitted, shrinkProgress);
    return {
      showPoints: true,
      showLine: true,
      showErrors: true,
      line,
      mse: meanSquaredErrorForLine(points, line),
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
