import { describe, expect, it } from "vitest";

import {
  LAB_DATASET,
  createKnnState,
  knn,
} from "../models/knn";
import {
  LAB_POINT_CLASSES,
  NEAREST_INDEX,
  TEST_POINT,
  THREE_NEAREST_INDICES,
  classificationErrorForK,
  knnDekhoVisualState,
} from "./dekho-knn";
import type { DekhoPoint } from "./dekho";

const POINTS: DekhoPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
}));

describe("KNN Dekho visual state", () => {
  it("shows only the points in the first stage", () => {
    const visual = knnDekhoVisualState(POINTS, "points");
    expect(visual.showPoints).toBe(true);
    expect(visual.showLine).toBe(false);
    expect(visual.testPoint).toBeUndefined();
    expect(visual.mse).toBeNull();
  });

  it("shows the test point in the test-point stage", () => {
    const visual = knnDekhoVisualState(POINTS, "test-point");
    expect(visual.testPoint).toEqual(TEST_POINT);
    expect(TEST_POINT).toEqual({ x: 3, y: 2.5 });
    expect(visual.mse).toBeNull();
  });

  it("links the test point to its nearest neighbour at K = 1", () => {
    const visual = knnDekhoVisualState(POINTS, "nearest-neighbour");
    expect(visual.testPoint).toEqual(TEST_POINT);
    expect(visual.linkIndices).toEqual([NEAREST_INDEX]);
    expect(NEAREST_INDEX).toBe(5);
    expect(POINTS[5]).toEqual({ x: 3, y: 3 });
    expect(visual.mse).toBe(0);
  });

  it("links the test point to its three nearest neighbours in the vote stage", () => {
    const visual = knnDekhoVisualState(POINTS, "vote-flips");
    expect(visual.linkIndices).toEqual([...THREE_NEAREST_INDICES]);
    expect(THREE_NEAREST_INDICES).toEqual([5, 3, 4]);
    expect(visual.mse).toBe(0);
  });

  it("falls back to showing only the points for an unknown stage", () => {
    const visual = knnDekhoVisualState(POINTS, "bogus");
    expect(visual.showPoints).toBe(true);
    expect(visual.showLine).toBe(false);
    expect(visual.testPoint).toBeUndefined();
  });

  it("reports classification error 0 at K = 1 and K = 3 and 0.10 at K = 5", () => {
    expect(classificationErrorForK(1)).toBe(0);
    expect(classificationErrorForK(3)).toBe(0);
    expect(classificationErrorForK(5)).toBeCloseTo(0.1, 10);
    const state = createKnnState({ k: 5, trainingData: LAB_DATASET });
    expect(knn.loss(state, LAB_DATASET)).toBeCloseTo(0.1, 10);
  });

  it("lists the lab point classes in lab point order", () => {
    expect(LAB_POINT_CLASSES).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1, 1]);
  });
});
