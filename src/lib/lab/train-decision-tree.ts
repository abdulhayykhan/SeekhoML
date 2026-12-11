/**
 * Train Karo live numbers for Decision Tree, Phase 3.
 *
 * Pure maths for the Train panel of the Decision Tree lab. A tree
 * has no gradient descent, so there is no parameter update to show:
 * each training step grows the tree by one split, the leaf with
 * the best information gain, and the classification error falls.
 * Every number comes from the same model module as Khelo and
 * Samjho: the steps are replays of trainStep, and the split at
 * each step is the new internal node in the tree after that step,
 * with its entropy, information gain, and Gini gain computed from
 * its two new leaves.
 */

import {
  countSplits,
  createDecisionTreeStateForDataset,
  decisionTree,
  entropy,
  giniImpurity,
  listSplits,
  type DecisionTreeNode,
} from "@/lib/models/decision-tree";
import type { Dataset } from "@/lib/models/types";
import type { DecisionTreeLabPoint } from "./samjho-decision-tree";

/** One training step: one more split grown, error updated. */
export interface DecisionTreeTrainStep {
  step: number;
  feature: number;
  threshold: number;
  depth: number;
  nodeEntropy: number;
  nodeGini: number;
  informationGain: number;
  giniGain: number;
  leftCounts: [number, number];
  rightCounts: [number, number];
  error: number;
}

/** The full growing walkthrough for one max depth. */
export interface DecisionTreeTrainWalkthrough {
  steps: DecisionTreeTrainStep[];
  totalSplits: number;
}

/**
 * The new split node in a tree after a step, found by comparing
 * the split nodes before and after the step. The new node is the
 * one that was a leaf before, so it is the split node in the
 * after tree that is not in the before tree.
 */
function findNewSplit(
  before: DecisionTreeNode,
  after: DecisionTreeNode,
): DecisionTreeNode | null {
  const beforeKeys = new Set(
    listSplits(before).map(
      (node) => `${node.depth}:${node.feature}:${node.threshold}`,
    ),
  );
  for (const node of listSplits(after)) {
    const key = `${node.depth}:${node.feature}:${node.threshold}`;
    if (!beforeKeys.has(key)) {
      return node;
    }
  }
  return null;
}

/**
 * Replay trainStep from the initial state until the tree stops
 * growing, and record the split at each step. With no points
 * there are no steps.
 */
export function computeDecisionTreeTrainSteps(
  points: DecisionTreeLabPoint[],
  maxDepth: number,
): DecisionTreeTrainWalkthrough {
  if (points.length === 0) {
    return { steps: [], totalSplits: 0 };
  }
  const dataset: Dataset = points.map((point) => ({
    x: [point.x, point.y],
    y: point.class,
  }));
  const steps: DecisionTreeTrainStep[] = [];
  let state = createDecisionTreeStateForDataset(dataset, maxDepth);
  for (let step = 1; step <= 10; step += 1) {
    const before = state.parameters.tree;
    const result = decisionTree.trainStep(state, dataset);
    state = result.state;
    if (countSplits(state.parameters.tree) === countSplits(before)) {
      break;
    }
    const split = findNewSplit(before, state.parameters.tree);
    if (!split || !split.left || !split.right) {
      break;
    }
    const weightedEntropy =
      (split.left.samples / split.samples) * split.left.entropy +
      (split.right.samples / split.samples) * split.right.entropy;
    const weightedGini =
      (split.left.samples / split.samples) * split.left.gini +
      (split.right.samples / split.samples) * split.right.gini;
    steps.push({
      step,
      feature: split.feature as number,
      threshold: split.threshold as number,
      depth: split.depth,
      nodeEntropy: split.entropy,
      nodeGini: split.gini,
      informationGain: split.entropy - weightedEntropy,
      giniGain: split.gini - weightedGini,
      leftCounts: split.left.classCounts,
      rightCounts: split.right.classCounts,
      error: result.loss,
    });
  }
  return { steps, totalSplits: steps.length };
}

/** Entropy and Gini helpers re-exported for the Train panel text. */
export { entropy, giniImpurity };
