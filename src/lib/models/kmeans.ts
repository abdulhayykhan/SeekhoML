/**
 * K-Means model module, Phase 3.
 *
 * Implementation of the shared model module interface. K-Means is
 * the first unsupervised model in SeekhoML: the points have no
 * labels, so the model groups them around K centres called
 * centroids. One Lloyd iteration has two steps: the assignment
 * step, where every point joins its nearest centroid, and the
 * update step, where each centroid moves to the mean of the points
 * in its cluster. The loss is the within cluster sum of squares
 * (WCSS), the sum of the squared distance from every point to its
 * centroid, so a smaller WCSS means tighter clusters.
 *
 *   cluster = argmin(distance to centroid)
 *   centroid = mean of the points in its cluster
 *   WCSS = sum(distance(point, centroid) ^ 2)
 *
 * The lab dataset is twelve points in two features, six low on
 * the left and six high on the right, in two loose groups. The
 * starting centroids come from farthest point init: the first
 * point (1, 1), then the point farthest from it, (6, 7). At K = 2
 * the first assignment already splits the two groups, six points
 * each, and the first update moves the centroids to (1.5, 2) and
 * (5.5, 6), so the WCSS falls from 26 to 11. A second step
 * changes nothing, so the model has converged. At K = 1 the single
 * centroid ends at the overall mean (3.5, 4) with WCSS 107, at
 * K = 3 the WCSS ends at 8.17, and at K = 4 it ends at 5.33, so
 * the big fall ends at K = 2, which is the elbow.
 *
 * trainStep runs one Lloyd iteration: it assigns every point to
 * its nearest centroid, then moves each centroid to the mean of
 * its points. A cluster that gets no points keeps its old
 * centroid. Ties in the assignment go to the lowest cluster
 * number, so the result is always the same.
 */

import type {
  Dataset,
  ModelModule,
  ModelState,
  TrainStepResult,
} from "./types";

export interface KMeansParameters {
  /** K, the number of clusters and centroids. */
  k: number;
  /** The centroids, one [x, y] pair per cluster. */
  centroids: number[][];
}

export type KMeansState = ModelState<KMeansParameters>;

const DEFAULT_K = 2;

/** The twelve points of the K-Means lab, as (x, y) pairs. */
export const LAB_POINTS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, 2],
  [1, 3],
  [2, 1],
  [2, 2],
  [2, 3],
  [5, 5],
  [5, 6],
  [5, 7],
  [6, 5],
  [6, 6],
  [6, 7],
];

/** The lab points in model module dataset shape. */
export const LAB_DATASET: Dataset = LAB_POINTS.map(([x, y]) => ({
  x: [x, y],
}));

/** The test point, with the cluster it belongs to after training. */
export const TEST_POINT: { x: number; y: number; expectedCluster: number } = {
  x: 5.5,
  y: 6.5,
  expectedCluster: 1,
};

/** Squared Euclidean distance between two points. */
export function squaredDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("points must have the same number of features");
  }
  let total = 0;
  for (let index = 0; index < a.length; index += 1) {
    const diff = a[index] - b[index];
    total += diff * diff;
  }
  return total;
}

/** Euclidean distance between two points. */
export function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(squaredDistance(a, b));
}

/**
 * Index of the nearest centroid to a point. Ties go to the
 * lowest cluster number, so the assignment is always the same.
 */
export function nearestCentroidIndex(
  centroids: number[][],
  input: number[],
): number {
  if (centroids.length === 0) {
    throw new Error("K-Means has no centroids to assign to");
  }
  let best = 0;
  let bestDistance = squaredDistance(input, centroids[0]);
  for (let index = 1; index < centroids.length; index += 1) {
    const distance = squaredDistance(input, centroids[index]);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  return best;
}

/** The cluster of every point in a dataset, in dataset order. */
export function assignPoints(
  centroids: number[][],
  dataset: Dataset,
): number[] {
  return dataset.map((point) => nearestCentroidIndex(centroids, point.x));
}

/**
 * New centroids from an assignment: each centroid is the mean of
 * the points in its cluster. A cluster with no points keeps its
 * old centroid, so it can still win points back in a later step.
 */
export function updateCentroids(
  centroids: number[][],
  dataset: Dataset,
  assignments: number[],
): number[][] {
  const sums = centroids.map((centroid) => new Array(centroid.length).fill(0));
  const counts = new Array(centroids.length).fill(0);
  for (let index = 0; index < dataset.length; index += 1) {
    const cluster = assignments[index];
    counts[cluster] += 1;
    for (let feature = 0; feature < dataset[index].x.length; feature += 1) {
      sums[cluster][feature] += dataset[index].x[feature];
    }
  }
  return centroids.map((centroid, cluster) => {
    if (counts[cluster] === 0) {
      return [...centroid];
    }
    return sums[cluster].map((total) => total / counts[cluster]);
  });
}

/**
 * Farthest point starting centroids for a dataset: the first
 * point, then the point farthest from the centroids picked so
 * far, until there are K. Ties go to the earliest point in
 * dataset order, so the start is always the same. For the lab
 * data the K = 2 start is (1, 1) and (6, 7).
 */
export function farthestPointInit(dataset: Dataset, k: number): number[][] {
  if (dataset.length === 0) {
    throw new Error("dataset must contain at least one point");
  }
  if (!Number.isInteger(k) || k < 1) {
    throw new Error("K must be at least 1");
  }
  if (k > dataset.length) {
    throw new Error("K must not be larger than the number of points");
  }
  const centroids: number[][] = [[...dataset[0].x]];
  while (centroids.length < k) {
    let best: number[] | null = null;
    let bestDistance = -1;
    for (const point of dataset) {
      const distance = Math.min(
        ...centroids.map((centroid) => squaredDistance(point.x, centroid)),
      );
      if (distance > bestDistance) {
        bestDistance = distance;
        best = point.x;
      }
    }
    centroids.push([...(best as number[])]);
  }
  return centroids;
}

/**
 * Within cluster sum of squares: the sum of the squared distance
 * from every point to its nearest centroid.
 */
export function withinClusterSumOfSquares(
  centroids: number[][],
  dataset: Dataset,
): number {
  let total = 0;
  for (const point of dataset) {
    total += squaredDistance(
      point.x,
      centroids[nearestCentroidIndex(centroids, point.x)],
    );
  }
  return total;
}

export function createKmeansState(
  initialParameters: Partial<KMeansParameters> = {},
): KMeansState {
  const k = initialParameters.k ?? DEFAULT_K;
  const centroids =
    initialParameters.centroids ?? farthestPointInit(LAB_DATASET, k);
  return {
    parameters: { k, centroids },
    step: 0,
    lossHistory: [],
  };
}

function requireDataset(dataset: Dataset): void {
  if (dataset.length === 0) {
    throw new Error("dataset must contain at least one point");
  }
  for (const point of dataset) {
    if (point.x.length !== 2) {
      throw new Error("K-Means expects two input features per point");
    }
  }
}

function requireParameters(parameters: KMeansParameters): void {
  if (!Number.isInteger(parameters.k) || parameters.k < 1) {
    throw new Error("K must be at least 1");
  }
  if (parameters.centroids.length !== parameters.k) {
    throw new Error("the number of centroids must equal K");
  }
  for (const centroid of parameters.centroids) {
    if (centroid.length !== 2) {
      throw new Error("K-Means expects two input features per centroid");
    }
  }
}

function predictWith(
  parameters: KMeansParameters,
  input: number[],
): number {
  requireParameters(parameters);
  if (input.length !== 2) {
    throw new Error("K-Means expects two input features per point");
  }
  return nearestCentroidIndex(parameters.centroids, input);
}

export const kmeans: ModelModule<KMeansParameters> = {
  id: "kmeans",

  createInitialState: createKmeansState,

  predict(state, input) {
    return predictWith(state.parameters, input);
  },

  loss(state, dataset) {
    requireDataset(dataset);
    requireParameters(state.parameters);
    return withinClusterSumOfSquares(state.parameters.centroids, dataset);
  },

  trainStep(state, dataset): TrainStepResult<KMeansParameters> {
    requireDataset(dataset);
    requireParameters(state.parameters);
    const previousLoss = withinClusterSumOfSquares(
      state.parameters.centroids,
      dataset,
    );
    // One Lloyd iteration: every point joins its nearest centroid,
    // then each centroid moves to the mean of its points. The
    // parameters are new arrays, never a mutation of the old state.
    const assignments = assignPoints(state.parameters.centroids, dataset);
    const centroids = updateCentroids(
      state.parameters.centroids,
      dataset,
      assignments,
    );
    const parameters: KMeansParameters = {
      k: state.parameters.k,
      centroids,
    };
    const loss = withinClusterSumOfSquares(centroids, dataset);
    const nextState: KMeansState = {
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

/**
 * Train from the initial state until the WCSS stops falling, or
 * the step cap is reached. Every lab run converges in two steps:
 * the first step moves the centroids, the second changes nothing.
 */
export function trainToConvergence(
  dataset: Dataset,
  k: number,
  maxSteps = 100,
): KMeansState {
  let state = createKmeansState({
    k,
    centroids: farthestPointInit(dataset, k),
  });
  for (let step = 0; step < maxSteps; step += 1) {
    const result = kmeans.trainStep(state, dataset);
    state = result.state;
    if (result.loss === result.previousLoss) {
      break;
    }
  }
  return state;
}
