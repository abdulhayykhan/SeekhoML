import { describe, expect, it } from "vitest";

import {
  LAB_DATASET,
  TEST_POINT,
  bestSplit,
  buildTree,
  candidateSplits,
  countSplits,
  createDecisionTreeState,
  createDecisionTreeStateForDataset,
  decisionTree,
  entropy,
  giniImpurity,
  isLeaf,
  listLeaves,
  listSplits,
  treeDepth,
  type DecisionTreeParameters,
} from "./decision-tree";
import type { ModelModule } from "./types";

describe("Decision Tree model module", () => {
  it("implements the shared model module interface", () => {
    const model: ModelModule<DecisionTreeParameters> = decisionTree;
    expect(model.id).toBe("decision-tree");
    expect(typeof model.createInitialState).toBe("function");
    expect(typeof model.trainStep).toBe("function");
    expect(typeof model.predict).toBe("function");
    expect(typeof model.loss).toBe("function");
    expect(model.createInitialState().parameters.maxDepth).toBe(2);
    expect(isLeaf(model.createInitialState().parameters.tree)).toBe(true);
  });

  it("computes entropy and Gini for the worked node mixes", () => {
    // Root: 4 of class 0 and 8 of class 1.
    expect(entropy([4, 8])).toBeCloseTo(0.9183, 4);
    expect(giniImpurity([4, 8])).toBeCloseTo(0.4444, 4);
    // Left child of the root: 4 of class 0 and 2 of class 1.
    // -(2/3) log2(2/3) is 0.3900 and -(1/3) log2(1/3) is 0.5283.
    expect(entropy([4, 2])).toBeCloseTo(0.9183, 4);
    expect(giniImpurity([4, 2])).toBeCloseTo(0.4444, 4);
    // A pure node has entropy 0 and Gini 0, an empty node has 0 too.
    expect(entropy([6, 0])).toBe(0);
    expect(entropy([0, 6])).toBe(0);
    expect(entropy([0, 0])).toBe(0);
    expect(giniImpurity([6, 0])).toBe(0);
    expect(giniImpurity([0, 0])).toBe(0);
    // A balanced node has entropy 1 and Gini 0.5.
    expect(entropy([1, 1])).toBeCloseTo(1, 10);
    expect(giniImpurity([1, 1])).toBeCloseTo(0.5, 10);
  });

  it("ranks the root split x1 <= 3 first, ahead of x2 <= 3", () => {
    const splits = candidateSplits(LAB_DATASET);
    expect(splits).toHaveLength(6);
    const best = splits[0];
    expect(best.feature).toBe(0);
    expect(best.threshold).toBe(3);
    expect(best.leftCounts).toEqual([4, 2]);
    expect(best.rightCounts).toEqual([0, 6]);
    expect(best.weightedEntropy).toBeCloseTo(0.4591, 4);
    expect(best.informationGain).toBeCloseTo(0.4591, 4);
    expect(best.weightedGini).toBeCloseTo(0.2222, 4);
    expect(best.giniGain).toBeCloseTo(0.2222, 4);
    // The worse split, x2 <= 3: left 4 of class 0 and 4 of class 1,
    // right 0 of class 0 and 4 of class 1, weighted entropy 0.6667.
    const worse = splits.find(
      (split) => split.feature === 1 && split.threshold === 3,
    );
    expect(worse?.informationGain).toBeCloseTo(0.2516, 4);
    expect(worse?.giniGain).toBeCloseTo(0.1111, 4);
    expect(best.informationGain).toBeGreaterThan(
      worse?.informationGain ?? 0,
    );
    expect(bestSplit(LAB_DATASET)).toEqual(best);
  });

  it("grows the root split on the first trainStep, with error 0.1667", () => {
    const state = createDecisionTreeStateForDataset(LAB_DATASET, 2);
    // Majority leaf: 4 of class 0, 8 of class 1, predicts class 1.
    expect(state.parameters.tree.samples).toBe(12);
    expect(state.parameters.tree.classCounts).toEqual([4, 8]);
    expect(state.parameters.tree.prediction).toBe(1);
    expect(decisionTree.loss(state, LAB_DATASET)).toBeCloseTo(4 / 12, 10);
    const result = decisionTree.trainStep(state, LAB_DATASET);
    expect(result.previousLoss).toBeCloseTo(0.3333, 4);
    expect(result.loss).toBeCloseTo(0.1667, 4);
    expect(result.state.step).toBe(1);
    expect(result.state.lossHistory).toEqual([expect.closeTo(0.1667, 4)]);
    const tree = result.state.parameters.tree;
    expect(tree.feature).toBe(0);
    expect(tree.threshold).toBe(3);
    expect(tree.classCounts).toEqual([4, 8]);
    expect(tree.entropy).toBeCloseTo(0.9183, 4);
    expect(countSplits(tree)).toBe(1);
    expect(treeDepth(tree)).toBe(1);
    expect(tree.left?.prediction).toBe(0);
    expect(tree.right?.prediction).toBe(1);
    // The stump predicts class 0 on the left, so the two class 1
    // points at (1, 4) and (2, 5) are wrong, 2 of 12.
    expect(decisionTree.predict(result.state, [1, 4])).toBe(0);
    expect(decisionTree.predict(result.state, [1.5, 4.5])).toBe(0);
  });

  it("grows the left child split on the second trainStep, with error 0", () => {
    let state = createDecisionTreeState({ maxDepth: 2 });
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    const result = decisionTree.trainStep(state, LAB_DATASET);
    expect(result.previousLoss).toBeCloseTo(0.1667, 4);
    expect(result.loss).toBe(0);
    expect(result.state.step).toBe(2);
    expect(result.state.lossHistory).toEqual([
      expect.closeTo(0.1667, 4),
      0,
    ]);
    const tree = result.state.parameters.tree;
    expect(countSplits(tree)).toBe(2);
    expect(treeDepth(tree)).toBe(2);
    expect(listSplits(tree).map((node) => node.feature)).toEqual([0, 1]);
    expect(listSplits(tree).map((node) => node.threshold)).toEqual([3, 3]);
    expect(listLeaves(tree).map((leaf) => leaf.prediction)).toEqual([
      0, 1, 1,
    ]);
    expect(listLeaves(tree).map((leaf) => leaf.samples)).toEqual([4, 2, 6]);
    expect(decisionTree.predict(result.state, [1.5, 4.5])).toBe(1);
    expect(decisionTree.predict(result.state, [1.5, 1.5])).toBe(0);
    expect(decisionTree.predict(result.state, [4.5, 4.5])).toBe(1);
  });

  it("changes nothing on a third step, because every leaf is pure", () => {
    let state = createDecisionTreeState({ maxDepth: 2 });
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    const result = decisionTree.trainStep(state, LAB_DATASET);
    expect(result.loss).toBe(0);
    expect(result.previousLoss).toBe(0);
    expect(result.state.step).toBe(3);
    expect(countSplits(result.state.parameters.tree)).toBe(2);
  });

  it("stops at depth 1 when max depth is 1, with error 0.1667", () => {
    let state = createDecisionTreeState({ maxDepth: 1 });
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    expect(decisionTree.loss(state, LAB_DATASET)).toBeCloseTo(0.1667, 4);
    expect(countSplits(state.parameters.tree)).toBe(1);
    expect(treeDepth(state.parameters.tree)).toBe(1);
    const result = decisionTree.trainStep(state, LAB_DATASET);
    expect(countSplits(result.state.parameters.tree)).toBe(1);
    expect(result.loss).toBeCloseTo(0.1667, 4);
  });

  it("builds the same depth 2 tree in one call, and a stump at depth 1", () => {
    const full = buildTree(LAB_DATASET, 2);
    expect(countSplits(full)).toBe(2);
    expect(treeDepth(full)).toBe(2);
    expect(decisionTree.loss(
      createDecisionTreeState({ maxDepth: 2, tree: full }),
      LAB_DATASET,
    )).toBe(0);
    const stump = buildTree(LAB_DATASET, 1);
    expect(countSplits(stump)).toBe(1);
    expect(treeDepth(stump)).toBe(1);
    // A deeper max depth adds no split, because every leaf is pure.
    const deep = buildTree(LAB_DATASET, 3);
    expect(countSplits(deep)).toBe(2);
    expect(treeDepth(deep)).toBe(2);
  });

  it("computes loss from the same predictions as predict", () => {
    let state = createDecisionTreeState({ maxDepth: 2 });
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    state = decisionTree.trainStep(state, LAB_DATASET).state;
    const expected =
      LAB_DATASET.reduce(
        (wrong, point) =>
          wrong +
          (decisionTree.predict(state, point.x) !== (point.y ?? 0) ? 1 : 0),
        0,
      ) / LAB_DATASET.length;
    expect(decisionTree.loss(state, LAB_DATASET)).toBeCloseTo(expected, 10);
    expect(expected).toBe(0);
  });

  it("does not mutate the state passed to trainStep", () => {
    const state = createDecisionTreeState({ maxDepth: 2 });
    decisionTree.trainStep(state, LAB_DATASET);
    expect(state.step).toBe(0);
    expect(state.lossHistory).toEqual([]);
    expect(isLeaf(state.parameters.tree)).toBe(true);
  });

  it("rejects an empty dataset, a non-binary class, and a one dimensional point", () => {
    const state = createDecisionTreeState({ maxDepth: 2 });
    expect(() => decisionTree.loss(state, [])).toThrow(
      "dataset must contain at least one point",
    );
    expect(() => decisionTree.loss(state, [{ x: [1, 1] }])).toThrow(
      "every dataset point must have a target value",
    );
    expect(() =>
      decisionTree.loss(state, [{ x: [1, 1], y: 2 }]),
    ).toThrow("Decision Tree expects class 0 or 1");
    expect(() =>
      decisionTree.loss(state, [{ x: [1], y: 0 }]),
    ).toThrow("Decision Tree expects two input features per point");
  });

  it("rejects a max depth below 0", () => {
    const state = createDecisionTreeState({ maxDepth: -1 });
    expect(() => decisionTree.predict(state, [1, 1])).toThrow(
      "Max depth must be at least 0",
    );
    expect(() => decisionTree.trainStep(state, LAB_DATASET)).toThrow(
      "Max depth must be at least 0",
    );
  });

  it("names the test point (1.5, 4.5) with true class 1", () => {
    expect(TEST_POINT).toEqual({ x: 1.5, y: 4.5, expectedClass: 1 });
  });
});
