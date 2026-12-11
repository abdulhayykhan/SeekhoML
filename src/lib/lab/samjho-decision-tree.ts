/**
 * Samjho live numbers for Decision Tree, Phase 3.
 *
 * Pure maths for the Samjho panel of the Decision Tree lab. Every
 * number comes from the same shared state and the same model module
 * as Khelo and Train: the candidate splits come from
 * candidateSplits in the Decision Tree module, the errors by depth
 * come from buildTree in the same module, and the manual split is
 * scored with the same entropy and Gini functions. Nothing here
 * re-implements the model maths, so the table, the best split, and
 * the error by depth can never disagree with the other panels.
 */

import {
  buildTree,
  candidateSplits,
  decisionTree,
  entropy,
  giniImpurity,
  createDecisionTreeState,
  type CandidateSplit,
} from "@/lib/models/decision-tree";
import type { Dataset } from "@/lib/models/types";

/** One training point with its class, as the lab stores it. */
export interface DecisionTreeLabPoint {
  x: number;
  y: number;
  class: number;
}

/** Classification error of a fully grown tree at one max depth. */
export interface DecisionTreeErrorByDepth {
  depth: number;
  error: number;
}

/** Every live number the Samjho panel shows for one max depth. */
export interface DecisionTreeSamjhoNumbers {
  rootEntropy: number;
  rootGini: number;
  rootCounts: [number, number];
  bestSplit: CandidateSplit | null;
  candidateSplits: CandidateSplit[];
  leftChildSplit: CandidateSplit | null;
  leftChildEntropy: number;
  errorByDepth: DecisionTreeErrorByDepth[];
  errorAtMaxDepth: number;
  fullTreePrediction: number;
}

/** The depths the error table shows. */
export const SAMJHO_DEPTHS: readonly number[] = [0, 1, 2, 3];

/** One manual split chosen by the learner in Khelo. */
export interface ManualSplit {
  feature: number;
  threshold: number;
  leftCounts: [number, number];
  rightCounts: [number, number];
  weightedEntropy: number;
  informationGain: number;
  weightedGini: number;
  giniGain: number;
  leftPrediction: number;
  rightPrediction: number;
}

function toDataset(points: DecisionTreeLabPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x, point.y], y: point.class }));
}

/**
 * Score one manual split of the given points: the counts on each
 * side, the weighted entropy and Gini, and the information gain
 * and Gini gain against the parent node. With no points every
 * number is 0.
 */
export function computeManualSplit(
  points: DecisionTreeLabPoint[],
  feature: number,
  threshold: number,
): ManualSplit {
  const dataset = toDataset(points);
  if (dataset.length === 0) {
    return {
      feature,
      threshold,
      leftCounts: [0, 0],
      rightCounts: [0, 0],
      weightedEntropy: 0,
      informationGain: 0,
      weightedGini: 0,
      giniGain: 0,
      leftPrediction: 0,
      rightPrediction: 0,
    };
  }
  const left = dataset.filter((point) => point.x[feature] <= threshold);
  const right = dataset.filter((point) => point.x[feature] > threshold);
  const leftCounts: [number, number] = [
    left.filter((point) => (point.y ?? 0) === 0).length,
    left.filter((point) => (point.y ?? 0) === 1).length,
  ];
  const rightCounts: [number, number] = [
    right.filter((point) => (point.y ?? 0) === 0).length,
    right.filter((point) => (point.y ?? 0) === 1).length,
  ];
  const parentCounts: [number, number] = [
    leftCounts[0] + rightCounts[0],
    leftCounts[1] + rightCounts[1],
  ];
  const weightedEntropy =
    (left.length / dataset.length) * entropy(leftCounts) +
    (right.length / dataset.length) * entropy(rightCounts);
  const weightedGini =
    (left.length / dataset.length) * giniImpurity(leftCounts) +
    (right.length / dataset.length) * giniImpurity(rightCounts);
  return {
    feature,
    threshold,
    leftCounts,
    rightCounts,
    weightedEntropy,
    informationGain: entropy(parentCounts) - weightedEntropy,
    weightedGini,
    giniGain: giniImpurity(parentCounts) - weightedGini,
    leftPrediction: leftCounts[1] > leftCounts[0] ? 1 : 0,
    rightPrediction: rightCounts[1] > rightCounts[0] ? 1 : 0,
  };
}

/**
 * Build the candidate split table, the best split, the left child
 * split, and the error at depths 0, 1, 2, and 3 for the given
 * points and max depth, plus the full tree prediction for the
 * test point. With no points every number is 0.
 */
export function computeDecisionTreeSamjhoNumbers(
  points: DecisionTreeLabPoint[],
  testPoint: { x: number; y: number },
  maxDepth: number,
): DecisionTreeSamjhoNumbers {
  if (points.length === 0) {
    return {
      rootEntropy: 0,
      rootGini: 0,
      rootCounts: [0, 0],
      bestSplit: null,
      candidateSplits: [],
      leftChildSplit: null,
      leftChildEntropy: 0,
      errorByDepth: SAMJHO_DEPTHS.map((depth) => ({ depth, error: 0 })),
      errorAtMaxDepth: 0,
      fullTreePrediction: 0,
    };
  }
  const dataset = toDataset(points);
  const rootCounts: [number, number] = [
    points.filter((point) => point.class === 0).length,
    points.filter((point) => point.class === 1).length,
  ];
  const splits = candidateSplits(dataset);
  const bestSplit = splits[0] ?? null;
  // The left child is the points with x1 at or below the best
  // root threshold, when the root split is on x1. Its best split
  // is the second split the tree grows.
  const leftPoints =
    bestSplit && bestSplit.feature === 0
      ? points.filter((point) => point.x <= bestSplit.threshold)
      : [];
  const leftDataset = toDataset(leftPoints);
  const leftChildSplit =
    leftDataset.length > 0 ? (candidateSplits(leftDataset)[0] ?? null) : null;
  const leftCounts: [number, number] = [
    leftPoints.filter((point) => point.class === 0).length,
    leftPoints.filter((point) => point.class === 1).length,
  ];
  const errorByDepth: DecisionTreeErrorByDepth[] = SAMJHO_DEPTHS.map(
    (depth) => {
      const tree = buildTree(dataset, depth);
      const state = createDecisionTreeState({ maxDepth: depth, tree });
      return { depth, error: decisionTree.loss(state, dataset) };
    },
  );
  const fullTree = buildTree(dataset, maxDepth);
  const fullState = createDecisionTreeState({
    maxDepth,
    tree: fullTree,
  });
  return {
    rootEntropy: entropy(rootCounts),
    rootGini: giniImpurity(rootCounts),
    rootCounts,
    bestSplit,
    candidateSplits: splits,
    leftChildSplit,
    leftChildEntropy: entropy(leftCounts),
    errorByDepth,
    errorAtMaxDepth:
      errorByDepth.find((entry) => entry.depth === maxDepth)?.error ?? 0,
    fullTreePrediction: decisionTree.predict(fullState, [
      testPoint.x,
      testPoint.y,
    ]),
  };
}
