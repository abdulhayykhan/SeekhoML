/**
 * K-Nearest Neighbours model module, Phase 3.
 *
 * Implementation of the shared model module interface. KNN stores the
 * training points and answers by voting: for a new point it measures
 * the Euclidean distance to every stored point, takes the K nearest,
 * and predicts the majority class among them. There is no training
 * phase, so trainStep returns the same parameters with the current
 * loss, and the loss is the mean classification error on the given
 * dataset, computed from the same predictions predict returns.
 *
 *   d = sqrt((x1 - a1) ^ 2 + (x2 - a2) ^ 2)
 *   prediction = majority class of the K nearest neighbours
 *   classification error = (1 / n) * sum(prediction != y)
 *
 * The lab dataset is ten points in two features, five of class 0
 * low on the left and five of class 1 high on the right, with one
 * class 1 point at (3, 3) on its own between the two groups. The
 * test point (3, 2.5) is class 0: its nearest neighbour is (3, 3)
 * at distance 0.50, so K = 1 predicts class 1, but its three
 * nearest neighbours vote 2 to 1 for class 0, so K = 3 predicts
 * class 0. Ties in a vote are broken by the nearest neighbour in
 * the vote, and neighbours are ordered by distance, then x, then
 * y, then class, so the order is always the same.
 */

import type {
  Dataset,
  DatasetPoint,
  ModelModule,
  ModelState,
  TrainStepResult,
} from "./types";

export interface KnnParameters {
  /** K, the number of nearest neighbours that vote. */
  k: number;
  /** The stored training points, in dataset shape. */
  trainingData: DatasetPoint[];
}

export type KnnState = ModelState<KnnParameters>;

const DEFAULT_PARAMETERS: KnnParameters = {
  k: 3,
  trainingData: [],
};

/** The ten points of the KNN lab, as (x, y, class) triples. */
export const LAB_POINTS: readonly (readonly [number, number, number])[] = [
  [1, 1, 0],
  [1, 2, 0],
  [2, 1, 0],
  [2, 2, 0],
  [3, 1, 0],
  [3, 3, 1],
  [4, 4, 1],
  [4, 5, 1],
  [5, 4, 1],
  [5, 5, 1],
];

/** The lab points in model module dataset shape. */
export const LAB_DATASET: Dataset = LAB_POINTS.map(([x, y, label]) => ({
  x: [x, y],
  y: label,
}));

/** Euclidean distance between two points of the same length. */
export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("points must have the same number of features");
  }
  let total = 0;
  for (let index = 0; index < a.length; index += 1) {
    const diff = a[index] - b[index];
    total += diff * diff;
  }
  return Math.sqrt(total);
}

/** One stored point with its distance to a query point. */
export interface NearestNeighbour {
  point: DatasetPoint;
  distance: number;
  index: number;
}

/**
 * Compare two neighbours for sorting: by distance, then x, then y,
 * then class, so equal distances always order the same way.
 */
function compareNeighbours(a: NearestNeighbour, b: NearestNeighbour): number {
  if (a.distance !== b.distance) {
    return a.distance - b.distance;
  }
  for (let index = 0; index < a.point.x.length; index += 1) {
    if (a.point.x[index] !== b.point.x[index]) {
      return a.point.x[index] - b.point.x[index];
    }
  }
  const aClass = a.point.y ?? 0;
  const bClass = b.point.y ?? 0;
  return aClass - bClass;
}

/**
 * The stored points sorted by distance to the query point, nearest
 * first. The full sorted list is returned, so the lab can show the
 * distance table and reveal the neighbours one by one.
 */
export function sortedNeighbours(
  parameters: KnnParameters,
  input: number[],
): NearestNeighbour[] {
  if (parameters.trainingData.length === 0) {
    throw new Error("KNN has no training data to vote with");
  }
  return parameters.trainingData
    .map((point, index) => ({
      point,
      distance: euclideanDistance(point.x, input),
      index,
    }))
    .sort(compareNeighbours);
}

/** Majority vote of a list of neighbours, ties broken by the nearest. */
export function majorityVote(neighbours: NearestNeighbour[]): number {
  let class0 = 0;
  let class1 = 0;
  for (const neighbour of neighbours) {
    if ((neighbour.point.y ?? 0) === 1) {
      class1 += 1;
    } else {
      class0 += 1;
    }
  }
  if (class1 > class0) {
    return 1;
  }
  if (class0 > class1) {
    return 0;
  }
  return neighbours[0]?.point.y ?? 0;
}

export function createKnnState(
  initialParameters: Partial<KnnParameters> = {},
): KnnState {
  return {
    parameters: { ...DEFAULT_PARAMETERS, ...initialParameters },
    step: 0,
    lossHistory: [],
  };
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
      throw new Error("KNN expects class 0 or 1");
    }
    if (point.x.length !== 2) {
      throw new Error("KNN expects two input features per point");
    }
  }
}

function requireStoredData(parameters: KnnParameters): void {
  if (parameters.trainingData.length === 0) {
    throw new Error("KNN has no training data to vote with");
  }
  if (parameters.k < 1) {
    throw new Error("K must be at least 1");
  }
  for (const point of parameters.trainingData) {
    if (typeof point.y !== "number" || (point.y !== 0 && point.y !== 1)) {
      throw new Error("KNN expects class 0 or 1");
    }
    if (point.x.length !== 2) {
      throw new Error("KNN expects two input features per point");
    }
  }
}

function predictWith(parameters: KnnParameters, input: number[]): number {
  requireStoredData(parameters);
  const neighbours = sortedNeighbours(parameters, input).slice(
    0,
    Math.min(parameters.k, parameters.trainingData.length),
  );
  return majorityVote(neighbours);
}

function classificationError(
  parameters: KnnParameters,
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

export const knn: ModelModule<KnnParameters> = {
  id: "knn",

  createInitialState: createKnnState,

  predict(state, input) {
    return predictWith(state.parameters, input);
  },

  loss(state, dataset) {
    requireTargets(dataset);
    requireStoredData(state.parameters);
    return classificationError(state.parameters, dataset);
  },

  trainStep(
    state,
    dataset,
  ): TrainStepResult<KnnParameters> {
    requireTargets(dataset);
    requireStoredData(state.parameters);
    // KNN has no training phase: the parameters do not change, and
    // the loss before and after the step is the same current loss.
    // The step count still grows, so the loss history records one
    // entry per voting step the lab runs.
    const previousLoss = classificationError(state.parameters, dataset);
    const loss = previousLoss;
    const nextState: KnnState = {
      parameters: { ...state.parameters },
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
