/**
 * Dekho animation maths for K-Means, Phase 3.
 *
 * Pure helpers for the Dekho player of the K-Means lab. They return
 * the same DekhoVisualState shape as the KNN Dekho helpers, so the
 * shared DekhoPlayer can render them, but the numbers are K-Means:
 * there is no line to fit, the loss in the state is the WCSS, and
 * the centroids appear as amber crosses, with the points coloured
 * by cluster once the centroids appear.
 *
 * The starting centroids are (1, 1) and (6, 7), from farthest
 * point init, and the WCSS with them is 26. The first update
 * moves them to (1.5, 2) and (5.5, 6), and the WCSS falls to 11.
 * A second step changes nothing, so the model has converged, and
 * the test point at (5.5, 6.5) appears as an amber diamond.
 */

import {
  LAB_DATASET,
  TEST_POINT,
  createKmeansState,
  kmeans,
} from "@/lib/models/kmeans";
import {
  type DekhoPoint,
  type DekhoVisualState,
} from "./dekho";

/** The starting centroids, from farthest point init. */
export const INITIAL_CENTROIDS: readonly DekhoPoint[] = [
  { x: 1, y: 1 },
  { x: 6, y: 7 },
];

/** The centroids after the first update, the cluster means. */
export const TRAINED_CENTROIDS: readonly DekhoPoint[] = [
  { x: 1.5, y: 2 },
  { x: 5.5, y: 6 },
];

/** The test point the assignment challenge is judged on. */
export const KMEANS_TEST_POINT: DekhoPoint = {
  x: TEST_POINT.x,
  y: TEST_POINT.y,
};

/** The cluster of each lab point, in lab point order. */
export const LAB_POINT_CLUSTERS: readonly number[] = [
  0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1,
];

/**
 * WCSS after growing the model for the given number of steps at
 * K = 2, computed with the same trainStep as the model module.
 */
export function wcssAfterSteps(steps: number, k = 2): number {
  let state = createKmeansState({ k });
  for (let step = 0; step < steps; step += 1) {
    state = kmeans.trainStep(state, LAB_DATASET).state;
  }
  return kmeans.loss(state, LAB_DATASET);
}

/**
 * What the player shows for one stage. An unknown stage id falls
 * back to showing only the points.
 */
export function kmeansDekhoVisualState(
  _points: DekhoPoint[],
  stageId: string,
): DekhoVisualState {
  if (stageId === "first-centroids") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: wcssAfterSteps(0),
      centroids: [...INITIAL_CENTROIDS],
      pointClasses: LAB_POINT_CLUSTERS,
    };
  }
  if (stageId === "centroids-move") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: wcssAfterSteps(1),
      centroids: [...TRAINED_CENTROIDS],
      pointClasses: LAB_POINT_CLUSTERS,
    };
  }
  if (stageId === "converged") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: wcssAfterSteps(2),
      centroids: [...TRAINED_CENTROIDS],
      pointClasses: LAB_POINT_CLUSTERS,
      testPoint: KMEANS_TEST_POINT,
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
