/**
 * Decision Tree model module, Phase 3.
 *
 * Implementation of the shared model module interface. A decision
 * tree asks yes or no questions about the features, one split at a
 * time: at a node it picks a feature and a threshold, sends points
 * with the feature at or below the threshold left and the rest
 * right, and stops at a leaf that predicts the majority class of
 * the points that reached it. The split at each node is the one
 * with the best information gain, the biggest fall in entropy, so
 * the tree is grown from the data, never hardcoded. Gini impurity
 * is computed alongside entropy, and both criteria agree on the
 * splits of the lab dataset.
 *
 *   H = -sum(p * log2(p))
 *   Gini = 1 - sum(p ^ 2)
 *   information gain = H(parent) - weighted H(children)
 *   classification error = (1 / n) * sum(prediction != y)
 *
 * The lab dataset is twelve points in two features, four of class
 * 0 and eight of class 1. The root split is x1 <= 3: the left side
 * holds four of class 0 and two of class 1, the right side holds
 * six of class 1, so the information gain is 0.4591. The next
 * split is x2 <= 3 on the left side, which separates the four
 * class 0 points from the two class 1 points, so both leaves are
 * pure and the tree at depth 2 has classification error 0. A
 * stump at depth 1 has error 0.1667, because the two class 1
 * points on the left are predicted class 0.
 *
 * trainStep grows the tree one split at a time: it finds the
 * impure leaf with the best information gain, within the max
 * depth, and splits that leaf only. Audit group 5 (B12): the lab
 * initial state is one leaf holding all points and predicting
 * their majority class. On the lab points that is class 1, so
 * the baseline error is 4 of 12, about 0.33, not 8 of 12. The
 * first step grows the root split and the second step grows the
 * left child split. After that every leaf is pure.
 */

import type {
  Dataset,
  ModelModule,
  ModelState,
  TrainStepResult,
} from "./types";

export interface DecisionTreeNode {
  /** Majority class of the points that reached this node. */
  prediction: number;
  /** Number of training points that reached this node. */
  samples: number;
  /** [class 0 count, class 1 count] at this node. */
  classCounts: [number, number];
  /** Entropy of the class mix at this node. */
  entropy: number;
  /** Gini impurity of the class mix at this node. */
  gini: number;
  /** Depth of this node, 0 at the root. */
  depth: number;
  /** Split feature, present on internal nodes only. */
  feature?: number;
  /** Split threshold, present on internal nodes only. */
  threshold?: number;
  /** Left child, points at or below the threshold. */
  left?: DecisionTreeNode;
  /** Right child, points above the threshold. */
  right?: DecisionTreeNode;
}

export interface DecisionTreeParameters {
  /** Max depth the tree may grow to, 0 at the root leaf. */
  maxDepth: number;
  /** The learned tree, a single leaf before any training step. */
  tree: DecisionTreeNode;
}

export type DecisionTreeState = ModelState<DecisionTreeParameters>;

const DEFAULT_PARAMETERS: DecisionTreeParameters = {
  maxDepth: 2,
  tree: {
    prediction: 0,
    samples: 0,
    classCounts: [0, 0],
    entropy: 0,
    gini: 0,
    depth: 0,
  },
};

/** The twelve points of the Decision Tree lab, as (x1, x2, class) triples. */
export const LAB_POINTS: readonly (readonly [number, number, number])[] = [
  [1, 1, 0],
  [1, 2, 0],
  [2, 1, 0],
  [2, 2, 0],
  [1, 4, 1],
  [2, 5, 1],
  [4, 1, 1],
  [4, 2, 1],
  [5, 1, 1],
  [5, 2, 1],
  [4, 4, 1],
  [5, 5, 1],
];

/** The lab points in model module dataset shape. */
export const LAB_DATASET: Dataset = LAB_POINTS.map(([x, y, label]) => ({
  x: [x, y],
  y: label,
}));

/** The test point, with its true class 1. */
export const TEST_POINT: { x: number; y: number; expectedClass: number } = {
  x: 1.5,
  y: 4.5,
  expectedClass: 1,
};

/** Entropy of a [class 0 count, class 1 count] pair, in bits. */
export function entropy(classCounts: readonly [number, number]): number {
  const total = classCounts[0] + classCounts[1];
  if (total === 0) {
    return 0;
  }
  let value = 0;
  for (const count of classCounts) {
    if (count > 0) {
      const p = count / total;
      value -= p * Math.log2(p);
    }
  }
  return value;
}

/** Gini impurity of a [class 0 count, class 1 count] pair. */
export function giniImpurity(
  classCounts: readonly [number, number],
): number {
  const total = classCounts[0] + classCounts[1];
  if (total === 0) {
    return 0;
  }
  const p0 = classCounts[0] / total;
  const p1 = classCounts[1] / total;
  return 1 - p0 * p0 - p1 * p1;
}

/** [class 0 count, class 1 count] of a dataset. */
export function classCountsOf(dataset: Dataset): [number, number] {
  let class0 = 0;
  let class1 = 0;
  for (const point of dataset) {
    if ((point.y ?? 0) === 1) {
      class1 += 1;
    } else {
      class0 += 1;
    }
  }
  return [class0, class1];
}

/** Majority class, ties go to class 0 so the result is always the same. */
export function majorityClass(
  classCounts: readonly [number, number],
): number {
  return classCounts[1] > classCounts[0] ? 1 : 0;
}

/** True when the node has no split, so it is a leaf. */
export function isLeaf(node: DecisionTreeNode): boolean {
  return node.feature === undefined;
}

/** A leaf for the given points at the given depth. */
export function makeLeaf(
  dataset: Dataset,
  depth: number,
): DecisionTreeNode {
  const counts = classCountsOf(dataset);
  return {
    prediction: majorityClass(counts),
    samples: dataset.length,
    classCounts: counts,
    entropy: entropy(counts),
    gini: giniImpurity(counts),
    depth,
  };
}

/** One candidate split of a dataset, with its information gain. */
export interface CandidateSplit {
  feature: number;
  threshold: number;
  leftCounts: [number, number];
  rightCounts: [number, number];
  weightedEntropy: number;
  informationGain: number;
  weightedGini: number;
  giniGain: number;
}

/**
 * Every candidate split of a dataset: for each feature, every
 * midpoint between two neighbouring sorted values. Sorted best
 * first by information gain, then by Gini gain, then by feature,
 * then by threshold, so the best split is always the same.
 */
export function candidateSplits(dataset: Dataset): CandidateSplit[] {
  const total = dataset.length;
  if (total === 0) {
    return [];
  }
  const parentCounts = classCountsOf(dataset);
  const parentEntropy = entropy(parentCounts);
  const parentGini = giniImpurity(parentCounts);
  const splits: CandidateSplit[] = [];
  for (let feature = 0; feature < 2; feature += 1) {
    const values = [...new Set(dataset.map((point) => point.x[feature]))].sort(
      (a, b) => a - b,
    );
    for (let index = 0; index + 1 < values.length; index += 1) {
      const threshold = (values[index] + values[index + 1]) / 2;
      const left = dataset.filter((point) => point.x[feature] <= threshold);
      const right = dataset.filter((point) => point.x[feature] > threshold);
      if (left.length === 0 || right.length === 0) {
        continue;
      }
      const leftCounts = classCountsOf(left);
      const rightCounts = classCountsOf(right);
      const weightedEntropy =
        (left.length / total) * entropy(leftCounts) +
        (right.length / total) * entropy(rightCounts);
      const weightedGini =
        (left.length / total) * giniImpurity(leftCounts) +
        (right.length / total) * giniImpurity(rightCounts);
      splits.push({
        feature,
        threshold,
        leftCounts,
        rightCounts,
        weightedEntropy,
        informationGain: parentEntropy - weightedEntropy,
        weightedGini,
        giniGain: parentGini - weightedGini,
      });
    }
  }
  splits.sort((a, b) => {
    if (a.informationGain !== b.informationGain) {
      return b.informationGain - a.informationGain;
    }
    if (a.giniGain !== b.giniGain) {
      return b.giniGain - a.giniGain;
    }
    if (a.feature !== b.feature) {
      return a.feature - b.feature;
    }
    return a.threshold - b.threshold;
  });
  return splits;
}

/**
 * The best split of a dataset, or null when no split lowers the
 * entropy. A split with information gain 0 adds nothing, so the
 * tree stops there instead of growing a useless branch.
 */
export function bestSplit(dataset: Dataset): CandidateSplit | null {
  const splits = candidateSplits(dataset);
  const best = splits[0];
  if (!best || best.informationGain <= 0) {
    return null;
  }
  return best;
}

/**
 * The full greedy tree for a dataset at a max depth: split a node
 * while it is impure, within the max depth, and its best split
 * lowers the entropy.
 */
export function buildTree(
  dataset: Dataset,
  maxDepth: number,
  depth = 0,
): DecisionTreeNode {
  const counts = classCountsOf(dataset);
  if (
    depth >= maxDepth ||
    counts[0] === 0 ||
    counts[1] === 0 ||
    dataset.length < 2
  ) {
    return makeLeaf(dataset, depth);
  }
  const split = bestSplit(dataset);
  if (!split) {
    return makeLeaf(dataset, depth);
  }
  const left = dataset.filter(
    (point) => point.x[split.feature] <= split.threshold,
  );
  const right = dataset.filter(
    (point) => point.x[split.feature] > split.threshold,
  );
  const node = makeLeaf(dataset, depth);
  return {
    ...node,
    feature: split.feature,
    threshold: split.threshold,
    left: buildTree(left, maxDepth, depth + 1),
    right: buildTree(right, maxDepth, depth + 1),
  };
}

/** Number of splits in a tree, the internal nodes. */
export function countSplits(node: DecisionTreeNode): number {
  if (isLeaf(node)) {
    return 0;
  }
  return (
    1 +
    countSplits(node.left as DecisionTreeNode) +
    countSplits(node.right as DecisionTreeNode)
  );
}

/** Deepest leaf depth in a tree. */
export function treeDepth(node: DecisionTreeNode): number {
  if (isLeaf(node)) {
    return node.depth;
  }
  return Math.max(
    treeDepth(node.left as DecisionTreeNode),
    treeDepth(node.right as DecisionTreeNode),
  );
}

/** The split nodes of a tree, in pre-order, root first. */
export function listSplits(node: DecisionTreeNode): DecisionTreeNode[] {
  if (isLeaf(node)) {
    return [];
  }
  return [
    node,
    ...listSplits(node.left as DecisionTreeNode),
    ...listSplits(node.right as DecisionTreeNode),
  ];
}

/** The leaves of a tree, in pre-order, left first. */
export function listLeaves(node: DecisionTreeNode): DecisionTreeNode[] {
  if (isLeaf(node)) {
    return [node];
  }
  return [
    ...listLeaves(node.left as DecisionTreeNode),
    ...listLeaves(node.right as DecisionTreeNode),
  ];
}

export function createDecisionTreeState(
  initialParameters: Partial<DecisionTreeParameters> = {},
): DecisionTreeState {
  return {
    parameters: { ...DEFAULT_PARAMETERS, ...initialParameters },
    step: 0,
    lossHistory: [],
  };
}

/**
 * Initial state for a known dataset, audit group 5 (B12): one leaf
 * holding every point, predicting the majority class, with the
 * real class counts, entropy, and Gini. Its error is the root
 * majority baseline. On the lab points, 4 of class 0 and 8 of
 * class 1, it predicts class 1 and the error is 4/12.
 */
export function createDecisionTreeStateForDataset(
  dataset: Dataset,
  maxDepth = 2,
): DecisionTreeState {
  return createDecisionTreeState({
    maxDepth,
    tree: makeLeaf(dataset, 0),
  });
}

function requireTargets(dataset: Dataset): void {
  if (dataset.length === 0) {
    throw new Error("dataset must contain at least one point");
  }
  for (const point of dataset) {
    if (typeof point.y !== "number" || Number.isNaN(point.y)) {
      throw new Error("every dataset point must have a target value");
    }
    if (point.y !== 0 && point.y !== 1) {
      throw new Error("Decision Tree expects class 0 or 1");
    }
    if (point.x.length !== 2) {
      throw new Error("Decision Tree expects two input features per point");
    }
  }
}

function requireParameters(parameters: DecisionTreeParameters): void {
  if (!Number.isInteger(parameters.maxDepth) || parameters.maxDepth < 0) {
    throw new Error("Max depth must be at least 0");
  }
}

function predictWith(
  parameters: DecisionTreeParameters,
  input: number[],
): number {
  requireParameters(parameters);
  if (input.length !== 2) {
    throw new Error("Decision Tree expects two input features per point");
  }
  let node = parameters.tree;
  while (!isLeaf(node)) {
    const feature = node.feature as number;
    const threshold = node.threshold as number;
    node =
      input[feature] <= threshold
        ? (node.left as DecisionTreeNode)
        : (node.right as DecisionTreeNode);
  }
  return node.prediction;
}

function classificationError(
  parameters: DecisionTreeParameters,
  dataset: Dataset,
): number {
  let wrong = 0;
  for (const point of dataset) {
    if (predictWith(parameters, point.x) !== (point.y ?? 0)) {
      wrong += 1;
    }
  }
  return wrong / dataset.length;
}

interface LeafChoice {
  leaf: DecisionTreeNode;
  split: CandidateSplit;
  subset: Dataset;
}

/** One condition on the path from the root to a leaf. */
interface PathCondition {
  feature: number;
  threshold: number;
  goLeft: boolean;
}

/** Points of a dataset that reach a leaf, by its path conditions. */
function subsetForPath(
  dataset: Dataset,
  path: PathCondition[],
): Dataset {
  return dataset.filter((point) =>
    path.every((condition) =>
      condition.goLeft
        ? point.x[condition.feature] <= condition.threshold
        : point.x[condition.feature] > condition.threshold,
    ),
  );
}

function collectLeaves(
  node: DecisionTreeNode,
  path: PathCondition[],
  collected: { leaf: DecisionTreeNode; path: PathCondition[] }[],
): void {
  if (isLeaf(node)) {
    collected.push({ leaf: node, path });
    return;
  }
  collectLeaves(node.left as DecisionTreeNode, [
    ...path,
    {
      feature: node.feature as number,
      threshold: node.threshold as number,
      goLeft: true,
    },
  ], collected);
  collectLeaves(node.right as DecisionTreeNode, [
    ...path,
    {
      feature: node.feature as number,
      threshold: node.threshold as number,
      goLeft: false,
    },
  ], collected);
}

/**
 * The one leaf to split next: the impure leaf within the max depth
 * whose best split has the highest information gain. Ties go to
 * the shallower leaf, then to the leftmost leaf, so the choice is
 * always the same.
 */
function chooseLeafToSplit(
  tree: DecisionTreeNode,
  dataset: Dataset,
  maxDepth: number,
): LeafChoice | null {
  const collected: { leaf: DecisionTreeNode; path: PathCondition[] }[] = [];
  collectLeaves(tree, [], collected);
  let best: LeafChoice | null = null;
  for (const { leaf, path } of collected) {
    if (leaf.depth >= maxDepth) {
      continue;
    }
    // The subset decides whether the leaf can split, not the
    // stored entropy: the initial leaf has no samples yet, so its
    // stored entropy is 0, but the full dataset it stands for is
    // mixed and splits.
    const subset = subsetForPath(dataset, path);
    const subsetCounts = classCountsOf(subset);
    if (subsetCounts[0] === 0 || subsetCounts[1] === 0) {
      continue;
    }
    const split = bestSplit(subset);
    if (!split) {
      continue;
    }
    if (
      !best ||
      split.informationGain > best.split.informationGain ||
      (split.informationGain === best.split.informationGain &&
        leaf.depth < best.leaf.depth)
    ) {
      best = { leaf, split, subset };
    }
  }
  return best;
}

function splitLeaf(
  node: DecisionTreeNode,
  target: DecisionTreeNode,
  choice: LeafChoice,
): DecisionTreeNode {
  if (node === target) {
    const left = choice.subset.filter(
      (point) => point.x[choice.split.feature] <= choice.split.threshold,
    );
    const right = choice.subset.filter(
      (point) => point.x[choice.split.feature] > choice.split.threshold,
    );
    const base = makeLeaf(choice.subset, node.depth);
    return {
      ...base,
      feature: choice.split.feature,
      threshold: choice.split.threshold,
      left: makeLeaf(left, node.depth + 1),
      right: makeLeaf(right, node.depth + 1),
    };
  }
  if (isLeaf(node)) {
    return node;
  }
  return {
    ...node,
    left: splitLeaf(node.left as DecisionTreeNode, target, choice),
    right: splitLeaf(node.right as DecisionTreeNode, target, choice),
  };
}

export const decisionTree: ModelModule<DecisionTreeParameters> = {
  id: "decision-tree",

  createInitialState: createDecisionTreeState,

  predict(state, input) {
    return predictWith(state.parameters, input);
  },

  loss(state, dataset) {
    requireTargets(dataset);
    return classificationError(state.parameters, dataset);
  },

  trainStep(
    state,
    dataset,
  ): TrainStepResult<DecisionTreeParameters> {
    requireTargets(dataset);
    requireParameters(state.parameters);
    const previousLoss = classificationError(state.parameters, dataset);
    const choice = chooseLeafToSplit(
      state.parameters.tree,
      dataset,
      state.parameters.maxDepth,
    );
    const tree = choice
      ? splitLeaf(state.parameters.tree, choice.leaf, choice)
      : state.parameters.tree;
    const parameters: DecisionTreeParameters = {
      maxDepth: state.parameters.maxDepth,
      tree,
    };
    const loss = classificationError(parameters, dataset);
    const nextState: DecisionTreeState = {
      parameters,
      step: state.step + 1,
      lossHistory: [...state.lossHistory, loss],
    };
    return {
      state: nextState,
      loss,
      previousLoss,
    };
  },
};
