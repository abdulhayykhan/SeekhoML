/**
 * Train Karo live numbers for K-Means, Phase 3.
 *
 * Pure maths for the Train panel of the K-Means lab. K-Means has
 * no gradient descent, so there is no parameter update to show:
 * each training step runs one Lloyd iteration, every point joins
 * its nearest centroid and each centroid moves to the mean of its
 * points, and the WCSS falls. Every number comes from the same
 * model module as Khelo and Samjho: the steps are replays of
 * trainStep, and the centroids before and after each step are the
 * centroids of the states around that step.
 */

import {
  assignPoints,
  createKmeansState,
  farthestPointInit,
  kmeans,
  type KMeansState,
} from "@/lib/models/kmeans";
import type { Dataset } from "@/lib/models/types";
import type { KmeansLabPoint } from "./samjho-kmeans";

/** One training step: one Lloyd iteration, WCSS updated. */
export interface KmeansTrainStep {
  step: number;
  centroidsBefore: number[][];
  centroidsAfter: number[][];
  clusterSizes: number[];
  wcssBefore: number;
  wcssAfter: number;
  /** True when the centroids did not move in this step. */
  converged: boolean;
}

/** The full training walkthrough for one K. */
export interface KmeansTrainWalkthrough {
  steps: KmeansTrainStep[];
  totalSteps: number;
}

function centroidsEqual(a: number[][], b: number[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** How many points fall in each cluster, for one assignment. */
export function clusterSizesOf(
  assignments: number[],
  k: number,
): number[] {
  const sizes = new Array(k).fill(0);
  for (const cluster of assignments) {
    sizes[cluster] += 1;
  }
  return sizes;
}

/**
 * Replay trainStep from the initial state until the centroids
 * stop moving, and record the centroids and the WCSS at each
 * step. The confirming step, where nothing moves, is included,
 * so the walkthrough ends with the model converged. With no
 * points there are no steps.
 */
export function computeKmeansTrainSteps(
  points: KmeansLabPoint[],
  k: number,
): KmeansTrainWalkthrough {
  if (points.length === 0 || k < 1) {
    return { steps: [], totalSteps: 0 };
  }
  const dataset: Dataset = points.map((point) => ({
    x: [point.x, point.y],
  }));
  const steps: KmeansTrainStep[] = [];
  let state = createKmeansState({
    k,
    centroids: farthestPointInit(dataset, k),
  });
  for (let step = 1; step <= 10; step += 1) {
    const before = state.parameters.centroids;
    const result = kmeans.trainStep(state, dataset);
    state = result.state;
    const after = state.parameters.centroids;
    const converged = centroidsEqual(before, after);
    const sizes = clusterSizesOf(assignPoints(after, dataset), k);
    steps.push({
      step,
      centroidsBefore: before,
      centroidsAfter: after,
      clusterSizes: sizes,
      wcssBefore: result.previousLoss,
      wcssAfter: result.loss,
      converged,
    });
    if (converged) {
      break;
    }
  }
  return { steps, totalSteps: steps.length };
}

/** The assigned cluster of the test point for a trained state. */
export function computeTestPointPrediction(
  state: KMeansState,
  testPoint: { x: number; y: number },
): number {
  return kmeans.predict(state, [testPoint.x, testPoint.y]);
}
