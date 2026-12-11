/**
 * Samjho live numbers for K-Means, Phase 3.
 *
 * Pure maths for the Samjho panel of the K-Means lab. Every number
 * comes from the same shared state and the same model module as
 * Khelo and Train: the assignments and the WCSS come from
 * nearestCentroidIndex and the kmeans loss, and the WCSS by K comes
 * from trainToConvergence. Nothing here re-implements the model
 * maths, so the table, the test point assignment, and the WCSS by
 * K can never disagree with the other panels.
 */

import {
  euclideanDistance,
  farthestPointInit,
  kmeans,
  nearestCentroidIndex,
  trainToConvergence,
  withinClusterSumOfSquares,
} from "@/lib/models/kmeans";
import type { Dataset } from "@/lib/models/types";

/** One training point, as the lab stores it. */
export interface KmeansLabPoint {
  x: number;
  y: number;
}

/** One row of the assignment table, in lab point order. */
export interface KmeansSamjhoRow {
  x: number;
  y: number;
  cluster: number;
  distance: number;
}

/** Converged WCSS at one K. */
export interface KmeansWcssByK {
  k: number;
  wcss: number;
}

/** Every live number the Samjho panel shows for one K and test point. */
export interface KmeansSamjhoNumbers {
  rows: KmeansSamjhoRow[];
  initialCentroids: number[][];
  convergedCentroids: number[][];
  initialWcss: number;
  convergedWcss: number;
  clusterSizes: number[];
  testPointCluster: number;
  testPointDistance: number;
  wcssByK: KmeansWcssByK[];
}

/** The K values the WCSS table shows. */
export const SAMJHO_K_VALUES: readonly number[] = [1, 2, 3, 4];

function toDataset(points: KmeansLabPoint[]): Dataset {
  return points.map((point) => ({ x: [point.x, point.y] }));
}

/**
 * Build the assignment table, the centroids before and after
 * training, the WCSS before and after, and the WCSS at K = 1, 2,
 * 3, 4 for the given points, test point, and K. With no points
 * there is nothing to cluster, so every number is 0.
 */
export function computeKmeansSamjhoNumbers(
  points: KmeansLabPoint[],
  testPoint: { x: number; y: number },
  k: number,
): KmeansSamjhoNumbers {
  if (points.length === 0 || k < 1) {
    return {
      rows: [],
      initialCentroids: [],
      convergedCentroids: [],
      initialWcss: 0,
      convergedWcss: 0,
      clusterSizes: [],
      testPointCluster: 0,
      testPointDistance: 0,
      wcssByK: SAMJHO_K_VALUES.map((value) => ({ k: value, wcss: 0 })),
    };
  }
  const dataset = toDataset(points);
  const initialCentroids = farthestPointInit(dataset, k);
  const initialWcss = withinClusterSumOfSquares(initialCentroids, dataset);
  const converged = trainToConvergence(dataset, k);
  const convergedCentroids = converged.parameters.centroids;
  const convergedWcss = kmeans.loss(converged, dataset);
  const clusterSizes = new Array(k).fill(0);
  const rows: KmeansSamjhoRow[] = points.map((point) => {
    const cluster = nearestCentroidIndex(convergedCentroids, [
      point.x,
      point.y,
    ]);
    clusterSizes[cluster] += 1;
    return {
      x: point.x,
      y: point.y,
      cluster,
      distance: euclideanDistance(
        [point.x, point.y],
        convergedCentroids[cluster],
      ),
    };
  });
  const testPointCluster = nearestCentroidIndex(convergedCentroids, [
    testPoint.x,
    testPoint.y,
  ]);
  return {
    rows,
    initialCentroids,
    convergedCentroids,
    initialWcss,
    convergedWcss,
    clusterSizes,
    testPointCluster,
    testPointDistance: euclideanDistance(
      [testPoint.x, testPoint.y],
      convergedCentroids[testPointCluster],
    ),
    wcssByK: SAMJHO_K_VALUES.map((value) => ({
      k: value,
      wcss: kmeans.loss(trainToConvergence(dataset, value), dataset),
    })),
  };
}
