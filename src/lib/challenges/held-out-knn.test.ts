import { describe, expect, it } from "vitest";

import {
  HELD_OUT_DATASET,
  HELD_OUT_DATASET_POINTS,
  TEST_POINT,
  computeHeldOutAccuracy,
  computeTestPointPrediction,
  isTestPointCorrect,
} from "./held-out-knn";
import { LAB_DATASET, knn, createKnnState } from "../models/knn";

describe("held-out dataset for KNN", () => {
  it("lists eight held-out points, including the test point", () => {
    expect(HELD_OUT_DATASET).toHaveLength(8);
    expect(HELD_OUT_DATASET_POINTS).toHaveLength(8);
    expect(TEST_POINT).toEqual({ x: 3, y: 2.5, expectedClass: 0 });
    expect(HELD_OUT_DATASET[7]).toEqual({ x: [3, 2.5], y: 0 });
  });

  it("predicts the test point class 1 at K = 1 and class 0 at K = 3", () => {
    expect(computeTestPointPrediction(1, LAB_DATASET)).toBe(1);
    expect(computeTestPointPrediction(3, LAB_DATASET)).toBe(0);
    expect(computeTestPointPrediction(5, LAB_DATASET)).toBe(0);
    expect(isTestPointCorrect(1, LAB_DATASET)).toBe(false);
    expect(isTestPointCorrect(3, LAB_DATASET)).toBe(true);
    expect(isTestPointCorrect(5, LAB_DATASET)).toBe(true);
  });

  it("has held-out accuracy 0.875 at K = 1 and 1.0 at K = 3 and K = 5", () => {
    // At K = 1 only the test point (3, 2.5) is wrong, 7 of 8, and
    // at K = 3 and K = 5 every held-out point is right, 8 of 8.
    expect(computeHeldOutAccuracy(1, LAB_DATASET)).toBeCloseTo(0.875, 10);
    expect(computeHeldOutAccuracy(3, LAB_DATASET)).toBe(1);
    expect(computeHeldOutAccuracy(5, LAB_DATASET)).toBe(1);
    expect(computeHeldOutAccuracy(7, LAB_DATASET)).toBe(1);
  });

  it("agrees with the KNN loss on the held-out set", () => {
    for (const k of [1, 3, 5]) {
      const state = createKnnState({ k, trainingData: LAB_DATASET });
      expect(computeHeldOutAccuracy(k, LAB_DATASET)).toBeCloseTo(
        1 - knn.loss(state, HELD_OUT_DATASET),
        10,
      );
    }
  });
});
