import { describe, expect, it } from "vitest";

import { LAB_DATASET } from "../models/decision-tree";
import { computeDecisionTreeTrainSteps } from "./train-decision-tree";
import type { DecisionTreeLabPoint } from "./samjho-decision-tree";

const POINTS: DecisionTreeLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

describe("Decision Tree Train steps", () => {
  it("grows two splits at max depth 2, root then left child", () => {
    const walkthrough = computeDecisionTreeTrainSteps(POINTS, 2);
    expect(walkthrough.totalSplits).toBe(2);
    expect(walkthrough.steps).toHaveLength(2);
    const [first, second] = walkthrough.steps;
    expect(first.step).toBe(1);
    expect(first.feature).toBe(0);
    expect(first.threshold).toBe(3);
    expect(first.depth).toBe(0);
    expect(first.nodeEntropy).toBeCloseTo(0.9183, 4);
    expect(first.informationGain).toBeCloseTo(0.4591, 4);
    expect(first.giniGain).toBeCloseTo(0.2222, 4);
    expect(first.leftCounts).toEqual([4, 2]);
    expect(first.rightCounts).toEqual([0, 6]);
    expect(first.error).toBeCloseTo(0.1667, 4);
    expect(second.step).toBe(2);
    expect(second.feature).toBe(1);
    expect(second.threshold).toBe(3);
    expect(second.depth).toBe(1);
    expect(second.nodeEntropy).toBeCloseTo(0.9183, 4);
    expect(second.informationGain).toBeCloseTo(0.9183, 4);
    expect(second.leftCounts).toEqual([4, 0]);
    expect(second.rightCounts).toEqual([0, 2]);
    expect(second.error).toBe(0);
  });

  it("grows one split at max depth 1", () => {
    const walkthrough = computeDecisionTreeTrainSteps(POINTS, 1);
    expect(walkthrough.totalSplits).toBe(1);
    expect(walkthrough.steps[0].error).toBeCloseTo(0.1667, 4);
  });

  it("grows two splits at max depth 3, because the third adds nothing", () => {
    const walkthrough = computeDecisionTreeTrainSteps(POINTS, 3);
    expect(walkthrough.totalSplits).toBe(2);
  });

  it("returns no steps with no points", () => {
    const walkthrough = computeDecisionTreeTrainSteps([], 2);
    expect(walkthrough.steps).toEqual([]);
    expect(walkthrough.totalSplits).toBe(0);
  });
});
