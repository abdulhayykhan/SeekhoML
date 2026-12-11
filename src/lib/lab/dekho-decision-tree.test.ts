import { describe, expect, it } from "vitest";

import { LAB_DATASET } from "../models/decision-tree";
import {
  LAB_POINT_CLASSES,
  TREE_TEST_POINT,
  classificationErrorAfterSteps,
  decisionTreeDekhoVisualState,
} from "./dekho-decision-tree";
import type { DekhoPoint } from "./dekho";

const POINTS: DekhoPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
}));

describe("Decision Tree Dekho visual state", () => {
  it("shows only the points in the first stage", () => {
    const visual = decisionTreeDekhoVisualState(POINTS, "points");
    expect(visual.showPoints).toBe(true);
    expect(visual.showLine).toBe(false);
    expect(visual.testPoint).toBeUndefined();
    expect(visual.mse).toBeNull();
  });

  it("shows error 0.17 after the first split", () => {
    const visual = decisionTreeDekhoVisualState(POINTS, "first-split");
    expect(visual.mse).toBeCloseTo(0.1667, 4);
    expect(visual.testPoint).toBeUndefined();
  });

  it("shows the test point and error 0 after the second split", () => {
    const visual = decisionTreeDekhoVisualState(POINTS, "second-split");
    expect(visual.testPoint).toEqual(TREE_TEST_POINT);
    expect(TREE_TEST_POINT).toEqual({ x: 1.5, y: 4.5 });
    expect(visual.mse).toBe(0);
  });

  it("keeps error 0 in the pruning stage, because no split is added", () => {
    const visual = decisionTreeDekhoVisualState(POINTS, "depth-pruning");
    expect(visual.testPoint).toEqual(TREE_TEST_POINT);
    expect(visual.mse).toBe(0);
  });

  it("falls back to showing only the points for an unknown stage", () => {
    const visual = decisionTreeDekhoVisualState(POINTS, "bogus");
    expect(visual.showPoints).toBe(true);
    expect(visual.showLine).toBe(false);
    expect(visual.testPoint).toBeUndefined();
  });

  it("reports error 0.33 before training, 0.17 after one step, and 0 after two", () => {
    expect(classificationErrorAfterSteps(0)).toBeCloseTo(4 / 12, 10);
    expect(classificationErrorAfterSteps(1)).toBeCloseTo(0.1667, 4);
    expect(classificationErrorAfterSteps(2)).toBe(0);
    expect(classificationErrorAfterSteps(3)).toBe(0);
  });

  it("lists the lab point classes in lab point order", () => {
    expect(LAB_POINT_CLASSES).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1]);
  });
});
