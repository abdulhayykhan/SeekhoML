/**
 * Held-out dataset for the KNN challenges, Phase 3.
 *
 * The points are defined in the spec (`content/specs/knn.md`) and
 * here in code, and nowhere the learner can see them: they are not
 * in the learner facing content file (`content/models/knn.json`),
 * and the lab never renders them. The held-out set has eight
 * points, seven of them far inside one class and one of them, the
 * test point (3, 2.5) with true class 0, sitting next to the lone
 * class 1 point at (3, 3).
 *
 * The held-out accuracy is always computed from the K the learner
 * chooses, through the same KNN model module as the visible loss,
 * and never from the visible loss. At K = 1 the accuracy is 7 of 8
 * (0.875), because (3, 2.5) is predicted class 1, and at K = 3 it
 * is 8 of 8 (1.0), because the vote flips to class 0.
 */

import { createKnnState, knn } from "@/lib/models/knn";
import type { Dataset } from "@/lib/models/types";

/** The test point, with its true class. */
export const TEST_POINT: { x: number; y: number; expectedClass: number } = {
  x: 3,
  y: 2.5,
  expectedClass: 0,
};

/** The held-out points, as (x, y, class) triples. */
export const HELD_OUT_DATASET_POINTS: readonly {
  x: number;
  y: number;
  class: number;
}[] = [
  { x: 1.5, y: 1.5, class: 0 },
  { x: 2.5, y: 1.5, class: 0 },
  { x: 1, y: 3, class: 0 },
  { x: 4.5, y: 4.5, class: 1 },
  { x: 3.5, y: 4.5, class: 1 },
  { x: 2.5, y: 2.5, class: 0 },
  { x: 3.5, y: 3.5, class: 1 },
  { x: 3, y: 2.5, class: 0 },
];

/** The held-out points in model module dataset shape. */
export const HELD_OUT_DATASET: Dataset = HELD_OUT_DATASET_POINTS.map(
  (point) => ({ x: [point.x, point.y], y: point.class }),
);

/**
 * Accuracy on the held-out points at K, computed through the KNN
 * model module. Returns 1 minus the classification error on the
 * held-out set.
 */
export function computeHeldOutAccuracy(
  k: number,
  trainingData: Dataset,
): number {
  const state = createKnnState({
    k,
    trainingData,
  });
  return 1 - knn.loss(state, HELD_OUT_DATASET);
}

/** The predicted class of the test point at K. */
export function computeTestPointPrediction(
  k: number,
  trainingData: Dataset,
): number {
  const state = createKnnState({ k, trainingData });
  return knn.predict(state, [TEST_POINT.x, TEST_POINT.y]);
}

/** True when the test point prediction at K is its true class. */
export function isTestPointCorrect(
  k: number,
  trainingData: Dataset,
): boolean {
  return (
    computeTestPointPrediction(k, trainingData) === TEST_POINT.expectedClass
  );
}
