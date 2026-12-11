/**
 * Dekho animation maths for K-Nearest Neighbours, Phase 3.
 *
 * Pure helpers for the Dekho player of the KNN lab. They return the
 * same DekhoVisualState shape as the linear Dekho helpers in
 * src/lib/lab/dekho.ts, so the shared DekhoPlayer can render them,
 * but the numbers are KNN: there is no line to fit, the loss in the
 * state is the classification error at the K of the stage, and the
 * test point at (3, 2.5) is linked to its nearest neighbours.
 *
 * The first vote is K = 1: the nearest neighbour is (3, 3) class 1
 * at distance 0.50, so the prediction is class 1. The flipped vote
 * is K = 3: the three nearest neighbours vote 2 to 1 for class 0,
 * so the prediction is class 0. The classification error is 0.00
 * at both K = 1 and K = 3 on the ten lab points.
 */

import {
  LAB_DATASET,
  createKnnState,
  knn,
} from "@/lib/models/knn";
import {
  type DekhoPoint,
  type DekhoVisualState,
} from "./dekho";

/** The test point the vote is about, with its true class 0. */
export const TEST_POINT: DekhoPoint = { x: 3, y: 2.5 };

/** Index of (3, 3) in the lab points, the nearest neighbour. */
export const NEAREST_INDEX = 5;

/** Indices of the three nearest neighbours of the test point. */
export const THREE_NEAREST_INDICES: readonly number[] = [5, 3, 4];

/** The class of each lab point, in lab point order. */
export const LAB_POINT_CLASSES: readonly number[] = LAB_DATASET.map(
  (point) => point.y ?? 0,
);

/**
 * Classification error on the lab points at K, computed with the
 * same loss function as the KNN model module. The Dekho points
 * carry two features, not a class, so the loss always runs on the
 * lab dataset in the model module, never on the chart points.
 */
export function classificationErrorForK(k: number): number {
  const state = createKnnState({ k, trainingData: LAB_DATASET });
  return knn.loss(state, LAB_DATASET);
}

/**
 * What the player shows for one stage. An unknown stage id falls
 * back to showing only the points.
 */
export function knnDekhoVisualState(
  _points: DekhoPoint[],
  stageId: string,
): DekhoVisualState {
  if (stageId === "test-point") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: null,
      testPoint: TEST_POINT,
    };
  }
  if (stageId === "nearest-neighbour") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: classificationErrorForK(1),
      testPoint: TEST_POINT,
      linkIndices: [NEAREST_INDEX],
    };
  }
  if (stageId === "vote-flips") {
    return {
      showPoints: true,
      showLine: false,
      showErrors: false,
      line: null,
      mse: classificationErrorForK(3),
      testPoint: TEST_POINT,
      linkIndices: [...THREE_NEAREST_INDICES],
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
