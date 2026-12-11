/**
 * Samjho live numbers for K-Nearest Neighbours, Phase 3.
 *
 * Pure maths for the Samjho panel of the KNN lab. Every number
 * comes from the same shared state and the same model module as
 * Khelo and Train: distances and votes come from
 * sortedNeighbours in the KNN module, and the classification
 * error comes from knn.loss. Nothing here re-implements the model
 * maths, so the table, the vote, and the error by K can never
 * disagree with the other panels.
 */

import {
  createKnnState,
  knn,
  sortedNeighbours,
  type NearestNeighbour,
} from "@/lib/models/knn";
import type { Dataset } from "@/lib/models/types";

/** One training point with its class, as the lab stores it. */
export interface KnnLabPoint {
  x: number;
  y: number;
  class: number;
}

/** One row of the distance table, nearest first. */
export interface KnnSamjhoRow {
  x: number;
  y: number;
  class: number;
  distance: number;
  rank: number;
  isNeighbour: boolean;
}

/** Classification error at one K. */
export interface KnnErrorByK {
  k: number;
  error: number;
}

/** Every live number the Samjho panel shows for one K and test point. */
export interface KnnSamjhoNumbers {
  rows: KnnSamjhoRow[];
  class0Votes: number;
  class1Votes: number;
  prediction: number;
  trainingError: number;
  accuracy: number;
  errorByK: KnnErrorByK[];
}

/** The K values the error table shows. */
export const SAMJHO_K_VALUES: readonly number[] = [1, 3, 5, 7, 9];

function toDataset(points: KnnLabPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x, point.y], y: point.class }));
}

/**
 * Build the distance table, the vote at K, the training error, and
 * the error at K = 1, 3, 5, 7, 9 for the given points, test point,
 * and K. With no points there is nothing to vote with, so every
 * number is 0 and the prediction is class 0.
 */
export function computeKnnSamjhoNumbers(
  points: KnnLabPoint[],
  testPoint: { x: number; y: number },
  k: number,
): KnnSamjhoNumbers {
  if (points.length === 0) {
    return {
      rows: [],
      class0Votes: 0,
      class1Votes: 0,
      prediction: 0,
      trainingError: 0,
      accuracy: 0,
      errorByK: SAMJHO_K_VALUES.map((value) => ({ k: value, error: 0 })),
    };
  }
  const dataset = toDataset(points);
  const state = createKnnState({ k, trainingData: dataset });
  const neighbours: NearestNeighbour[] = sortedNeighbours(
    state.parameters,
    [testPoint.x, testPoint.y],
  );
  const voting = neighbours.slice(0, Math.min(k, neighbours.length));
  const class0Votes = voting.filter(
    (item) => (item.point.y ?? 0) === 0,
  ).length;
  const class1Votes = voting.length - class0Votes;
  const prediction = knn.predict(state, [testPoint.x, testPoint.y]);
  const trainingError = knn.loss(state, dataset);
  const rows: KnnSamjhoRow[] = neighbours.map((item, index) => ({
    x: item.point.x[0],
    y: item.point.x[1],
    class: item.point.y ?? 0,
    distance: item.distance,
    rank: index + 1,
    isNeighbour: index < k,
  }));
  return {
    rows,
    class0Votes,
    class1Votes,
    prediction,
    trainingError,
    accuracy: 1 - trainingError,
    errorByK: SAMJHO_K_VALUES.map((value) => ({
      k: value,
      error: knn.loss(
        createKnnState({ k: value, trainingData: dataset }),
        dataset,
      ),
    })),
  };
}
