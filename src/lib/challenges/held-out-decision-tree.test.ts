import { describe, expect, it } from "vitest";

import {
  HELD_OUT_DATASET,
  HELD_OUT_DATASET_POINTS,
  TEST_POINT,
  computeHeldOutAccuracy,
  computeTestPointPrediction,
  isTestPointCorrect,
  trainTreeForDepth,
} from "./held-out-decision-tree";
import {
  LAB_DATASET,
  createDecisionTreeState,
  decisionTree,
} from "../models/decision-tree";

describe("held-out dataset for Decision Tree", () => {
  it("lists eight held-out points, including the test point", () => {
    expect(HELD_OUT_DATASET).toHaveLength(8);
    expect(HELD_OUT_DATASET_POINTS).toHaveLength(8);
    expect(TEST_POINT).toEqual({ x: 1.5, y: 4.5, expectedClass: 1 });
    expect(HELD_OUT_DATASET[2]).toEqual({ x: [1.5, 4.5], y: 1 });
  });

  it("predicts the test point class 0 at depth 1 and class 1 at depth 2", () => {
    const stump = trainTreeForDepth(1, LAB_DATASET);
    const full = trainTreeForDepth(2, LAB_DATASET);
    expect(computeTestPointPrediction(stump)).toBe(0);
    expect(computeTestPointPrediction(full)).toBe(1);
    expect(isTestPointCorrect(stump)).toBe(false);
    expect(isTestPointCorrect(full)).toBe(true);
    // Before any training step the single leaf predicts class 0,
    // so it also misses the test point.
    expect(
      computeTestPointPrediction(createDecisionTreeState({ maxDepth: 2 })),
    ).toBe(0);
  });

  it("has held-out accuracy 0.75 at depth 1 and 1.0 at depth 2", () => {
    // At depth 1 only the two class 1 points at high x2 on the
    // left are wrong, 6 of 8, and at depth 2 every point is right.
    const stump = trainTreeForDepth(1, LAB_DATASET);
    const full = trainTreeForDepth(2, LAB_DATASET);
    expect(computeHeldOutAccuracy(stump)).toBeCloseTo(0.75, 10);
    expect(computeHeldOutAccuracy(full)).toBe(1);
    expect(computeHeldOutAccuracy(full)).toBeGreaterThanOrEqual(0.9);
    // A deeper max depth adds no split, so the accuracy stays 1.0.
    expect(computeHeldOutAccuracy(trainTreeForDepth(3, LAB_DATASET))).toBe(
      1,
    );
  });

  it("agrees with the Decision Tree loss on the held-out set", () => {
    for (const maxDepth of [1, 2, 3]) {
      const state = trainTreeForDepth(maxDepth, LAB_DATASET);
      expect(computeHeldOutAccuracy(state)).toBeCloseTo(
        1 - decisionTree.loss(state, HELD_OUT_DATASET),
        10,
      );
    }
  });
});
