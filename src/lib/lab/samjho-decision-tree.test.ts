import { describe, expect, it } from "vitest";

import { LAB_DATASET } from "../models/decision-tree";
import {
  computeDecisionTreeSamjhoNumbers,
  computeManualSplit,
  type DecisionTreeLabPoint,
} from "./samjho-decision-tree";

const POINTS: DecisionTreeLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

describe("Decision Tree Samjho live numbers", () => {
  it("reports the root entropy and Gini, and the best split first", () => {
    const samjho = computeDecisionTreeSamjhoNumbers(
      POINTS,
      { x: 1.5, y: 4.5 },
      2,
    );
    expect(samjho.rootCounts).toEqual([4, 8]);
    expect(samjho.rootEntropy).toBeCloseTo(0.9183, 4);
    expect(samjho.rootGini).toBeCloseTo(0.4444, 4);
    expect(samjho.bestSplit?.feature).toBe(0);
    expect(samjho.bestSplit?.threshold).toBe(3);
    expect(samjho.bestSplit?.informationGain).toBeCloseTo(0.4591, 4);
    expect(samjho.candidateSplits).toHaveLength(6);
    expect(samjho.candidateSplits[1].feature).toBe(1);
    expect(samjho.candidateSplits[1].informationGain).toBeCloseTo(0.2516, 4);
  });

  it("reports the left child split x2 <= 3 with information gain 0.9183", () => {
    const samjho = computeDecisionTreeSamjhoNumbers(
      POINTS,
      { x: 1.5, y: 4.5 },
      2,
    );
    expect(samjho.leftChildEntropy).toBeCloseTo(0.9183, 4);
    expect(samjho.leftChildSplit?.feature).toBe(1);
    expect(samjho.leftChildSplit?.threshold).toBe(3);
    expect(samjho.leftChildSplit?.informationGain).toBeCloseTo(0.9183, 4);
    expect(samjho.leftChildSplit?.leftCounts).toEqual([4, 0]);
    expect(samjho.leftChildSplit?.rightCounts).toEqual([0, 2]);
  });

  it("reports the error by depth, 0.33 at depth 0, 0.17 at depth 1, 0 at depth 2", () => {
    const samjho = computeDecisionTreeSamjhoNumbers(
      POINTS,
      { x: 1.5, y: 4.5 },
      2,
    );
    expect(samjho.errorByDepth).toEqual([
      { depth: 0, error: expect.closeTo(0.3333, 4) },
      { depth: 1, error: expect.closeTo(0.1667, 4) },
      { depth: 2, error: 0 },
      { depth: 3, error: 0 },
    ]);
    expect(samjho.errorAtMaxDepth).toBe(0);
    expect(samjho.fullTreePrediction).toBe(1);
  });

  it("scores the manual split x1 <= 3 with information gain 0.4591", () => {
    const manual = computeManualSplit(POINTS, 0, 3);
    expect(manual.leftCounts).toEqual([4, 2]);
    expect(manual.rightCounts).toEqual([0, 6]);
    expect(manual.informationGain).toBeCloseTo(0.4591, 4);
    expect(manual.giniGain).toBeCloseTo(0.2222, 4);
    expect(manual.leftPrediction).toBe(0);
    expect(manual.rightPrediction).toBe(1);
  });

  it("scores a worse manual split, x2 <= 3, with information gain 0.2516", () => {
    const manual = computeManualSplit(POINTS, 1, 3);
    expect(manual.leftCounts).toEqual([4, 4]);
    expect(manual.rightCounts).toEqual([0, 4]);
    expect(manual.informationGain).toBeCloseTo(0.2516, 4);
  });

  it("returns zeros with no points", () => {
    const samjho = computeDecisionTreeSamjhoNumbers([], { x: 1.5, y: 4.5 }, 2);
    expect(samjho.rootEntropy).toBe(0);
    expect(samjho.bestSplit).toBeNull();
    expect(samjho.candidateSplits).toEqual([]);
    const manual = computeManualSplit([], 0, 3);
    expect(manual.informationGain).toBe(0);
  });
});
