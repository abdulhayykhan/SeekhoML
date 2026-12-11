/**
 * Dekho animation maths for Decision Tree, Phase 3.
 *
 * Pure helpers for the Dekho player of the Decision Tree lab. They
 * return the same DekhoVisualState shape as the KNN Dekho helpers,
 * so the shared DekhoPlayer can render them, but the numbers are
 * the tree: there is no line to fit, the loss in the state is the
 * classification error after the splits of the stage, and the test
 * point at (1.5, 4.5) appears once the tree is complete.
 *
 * The first split is x1 <= 3: the error falls from 0.33, the
 * single majority leaf predicting class 1 for every point
 * (4 of 12 points are class 0, so 4/12 are wrong), to 0.17. The
 * second split is x2 <= 3 on the left side, and the error falls
 * to 0.00. A deeper tree adds no split, so the pruning stage
 * keeps the error at 0.00.
 */

import {
  LAB_DATASET,
  TEST_POINT,
  createDecisionTreeStateForDataset,
  decisionTree,
} from "@/lib/models/decision-tree";
import {
  type DekhoPoint,
  type DekhoVisualState,
} from "./dekho";

/** The test point the tree is judged on, with its true class 1. */
export const TREE_TEST_POINT: DekhoPoint = {
  x: TEST_POINT.x,
  y: TEST_POINT.y,
};

/** The class of each lab point, in lab point order. */
export const LAB_POINT_CLASSES: readonly number[] = LAB_DATASET.map(
  (point) => point.y ?? 0,
);

/**
 * Classification error after growing the tree for the given
 * number of steps at the given max depth, computed with the same
 * trainStep as the model module.
 */
export function classificationErrorAfterSteps(
  steps: number,
  maxDepth = 2,
): number {
  let state = createDecisionTreeStateForDataset(LAB_DATASET, maxDepth);
  for (let step = 0; step < steps; step += 1) {
    state = decisionTree.trainStep(state, LAB_DATASET).state;
  }
  return decisionTree.loss(state, LAB_DATASET);
}

/**
 * What the player shows for one stage. An unknown stage id falls
 * back to showing only the points.
 */
export function decisionTreeDekhoVisualState(
  _points: DekhoPoint[],
  stageId: string,
): DekhoVisualState {
  if (stageId === "first-split") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: classificationErrorAfterSteps(1),
    };
  }
  if (stageId === "second-split") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: classificationErrorAfterSteps(2),
      testPoint: TREE_TEST_POINT,
    };
  }
  if (stageId === "depth-pruning") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: classificationErrorAfterSteps(2),
      testPoint: TREE_TEST_POINT,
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
