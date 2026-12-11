/**
 * Held-out dataset for the Decision Tree challenges, Phase 3.
 *
 * The points are defined in the spec (`content/specs/decision-tree.md`)
 * and here in code, and nowhere the learner can see them: they are not
 * in the learner facing content file (`content/models/decision-tree.json`),
 * and the lab never renders them. The held-out set has eight points,
 * two of class 0 low on the left at low x2 and six of class 1, two
 * low on the left at high x2 and four high on the right.
 *
 * The held-out accuracy is always computed from the trained tree
 * state, through the same Decision Tree model module as the visible
 * loss, and never from the visible loss. The single leaf before
 * training predicts class 0 for every point, so it gets 2 of 8
 * (0.25). The stump at depth 1 gets 6 of 8 (0.75), because it
 * predicts class 0 on the left and misses the two class 1 points
 * at high x2. The depth 2 tree gets 8 of 8 (1.0), because its left
 * child split separates them. The test point (1.5, 4.5) has true
 * class 1: the stump predicts class 0 for it, and the depth 2
 * tree predicts class 1.
 */

import {
  TEST_POINT,
  createDecisionTreeStateForDataset,
  decisionTree,
  type DecisionTreeState,
} from "@/lib/models/decision-tree";
import type { Dataset } from "@/lib/models/types";

export { TEST_POINT };

/** The held-out points, as (x, y, class) triples. */
export const HELD_OUT_DATASET_POINTS: readonly {
  x: number;
  y: number;
  class: number;
}[] = [
  { x: 1.5, y: 1.5, class: 0 },
  { x: 2.5, y: 1.5, class: 0 },
  { x: 1.5, y: 4.5, class: 1 },
  { x: 2.5, y: 4.5, class: 1 },
  { x: 3.5, y: 1.5, class: 1 },
  { x: 4.5, y: 1.5, class: 1 },
  { x: 3.5, y: 4.5, class: 1 },
  { x: 4.5, y: 4.5, class: 1 },
];

/** The held-out points in model module dataset shape. */
export const HELD_OUT_DATASET: Dataset = HELD_OUT_DATASET_POINTS.map(
  (point) => ({ x: [point.x, point.y], y: point.class }),
);

/**
 * A tree trained from scratch on the given training data at the
 * given max depth, grown until no leaf can split any further.
 */
export function trainTreeForDepth(
  maxDepth: number,
  trainingData: Dataset,
): DecisionTreeState {
  let state = createDecisionTreeStateForDataset(trainingData, maxDepth);
  for (let step = 0; step < 10; step += 1) {
    const result = decisionTree.trainStep(state, trainingData);
    state = result.state;
    if (result.loss === result.previousLoss) {
      break;
    }
  }
  return state;
}

/**
 * Accuracy on the held-out points for a trained tree state.
 * Returns 1 minus the classification error on the held-out set.
 */
export function computeHeldOutAccuracy(state: DecisionTreeState): number {
  return 1 - decisionTree.loss(state, HELD_OUT_DATASET);
}

/** The predicted class of the test point for a trained tree state. */
export function computeTestPointPrediction(state: DecisionTreeState): number {
  return decisionTree.predict(state, [TEST_POINT.x, TEST_POINT.y]);
}

/** True when the test point prediction is its true class. */
export function isTestPointCorrect(state: DecisionTreeState): boolean {
  return (
    computeTestPointPrediction(state) === TEST_POINT.expectedClass
  );
}
