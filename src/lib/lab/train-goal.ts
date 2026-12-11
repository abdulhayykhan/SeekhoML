/**
 * Train goal feasibility, audit fix pass group 3 (B2).
 *
 * Khelo points carry into Train Karo, so a goal written for the
 * starting points can become impossible, for example the Linear
 * outlier makes the best possible MSE 8.4028, far above the 0.05
 * goal. These helpers compute the best loss the current points
 * allow, so the Train goal can warn honestly and offer a reset
 * instead of trapping the learner.
 */

import { leastSquaresLine } from "./cost-explorer";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

export interface GoalPoint {
  x: number;
  y: number;
}

/**
 * The lowest MSE any line can reach on these points: the least
 * squares floor, or the variance of y when every x is the same and
 * only a flat line at the mean is defined.
 */
export function bestPossibleMse(points: readonly GoalPoint[]): number {
  if (points.length === 0) {
    return 0;
  }
  const joint = leastSquaresLine(points);
  if (joint) {
    return joint.loss;
  }
  const meanY =
    points.reduce((total, point) => total + point.y, 0) / points.length;
  return (
    points.reduce((total, point) => total + (point.y - meanY) ** 2, 0) /
    points.length
  );
}

/**
 * The lowest log loss these points allow. Separable points (or a
 * single class) can approach 0 as the boundary sharpens. Overlapping
 * classes have a finite best boundary, found with Newton iterations
 * on the exact log loss gradient and Hessian.
 */
export function bestPossibleLogLoss(points: readonly GoalPoint[]): number {
  if (points.length === 0) {
    return 0;
  }
  const class0 = points.filter((point) => point.y < 0.5);
  const class1 = points.filter((point) => point.y >= 0.5);
  if (class0.length === 0 || class1.length === 0) {
    return 0;
  }
  const separable =
    Math.max(...class0.map((point) => point.x)) <
      Math.min(...class1.map((point) => point.x)) ||
    Math.max(...class1.map((point) => point.x)) <
      Math.min(...class0.map((point) => point.x));
  if (separable) {
    return 0;
  }
  let weight = 0;
  let bias = 0;
  for (let iteration = 0; iteration < 100; iteration += 1) {
    let gradW = 0;
    let gradB = 0;
    let hWW = 1e-8;
    let hWB = 0;
    let hBB = 1e-8;
    for (const point of points) {
      const p = 1 / (1 + Math.exp(-(weight * point.x + bias)));
      const error = p - point.y;
      gradW += error * point.x;
      gradB += error;
      const curvature = p * (1 - p);
      hWW += curvature * point.x * point.x;
      hWB += curvature * point.x;
      hBB += curvature;
    }
    const determinant = hWW * hBB - hWB * hWB;
    if (Math.abs(determinant) < 1e-12) {
      break;
    }
    const stepW = (hBB * gradW - hWB * gradB) / determinant;
    const stepB = (hWW * gradB - hWB * gradW) / determinant;
    weight -= stepW;
    bias -= stepB;
    if (Math.abs(stepW) < 1e-10 && Math.abs(stepB) < 1e-10) {
      break;
    }
  }
  const dataset: Dataset = points.map((point) => ({
    x: [point.x],
    y: point.y,
  }));
  return logisticRegression.loss(
    createLogisticRegressionState({ weight, bias }),
    dataset,
  );
}
