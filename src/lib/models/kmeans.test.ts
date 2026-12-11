import { describe, expect, it } from "vitest";

import {
  LAB_DATASET,
  TEST_POINT,
  assignPoints,
  createKmeansState,
  euclideanDistance,
  farthestPointInit,
  kmeans,
  nearestCentroidIndex,
  trainToConvergence,
  updateCentroids,
  withinClusterSumOfSquares,
} from "./kmeans";
import type { Dataset } from "./types";

describe("kmeans model module", () => {
  it("starts at K = 2 with farthest point centroids (1, 1) and (6, 7)", () => {
    const state = createKmeansState();
    expect(state.parameters.k).toBe(2);
    expect(state.parameters.centroids).toEqual([
      [1, 1],
      [6, 7],
    ]);
    expect(state.step).toBe(0);
    expect(state.lossHistory).toEqual([]);
    expect(kmeans.loss(state, LAB_DATASET)).toBe(26);
  });

  it("picks the first point, then the farthest point, as starting centroids", () => {
    expect(farthestPointInit(LAB_DATASET, 1)).toEqual([[1, 1]]);
    expect(farthestPointInit(LAB_DATASET, 2)).toEqual([
      [1, 1],
      [6, 7],
    ]);
    expect(farthestPointInit(LAB_DATASET, 3)).toEqual([
      [1, 1],
      [6, 7],
      [2, 3],
    ]);
    expect(farthestPointInit(LAB_DATASET, 4)).toEqual([
      [1, 1],
      [6, 7],
      [2, 3],
      [5, 5],
    ]);
  });

  it("assigns the six left points to cluster 0 and the six right points to cluster 1", () => {
    const state = createKmeansState();
    expect(assignPoints(state.parameters.centroids, LAB_DATASET)).toEqual([
      0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1,
    ]);
    expect(kmeans.predict(state, [5.5, 6.5])).toBe(1);
    expect(kmeans.predict(state, [1.5, 2])).toBe(0);
    expect(euclideanDistance([2, 2], [1.5, 2])).toBeCloseTo(0.5, 10);
  });

  it("moves the centroids to the cluster means in the first step, WCSS 26 to 11", () => {
    const start = createKmeansState();
    const result = kmeans.trainStep(start, LAB_DATASET);
    expect(result.previousLoss).toBe(26);
    expect(result.state.parameters.centroids).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(result.loss).toBe(11);
    expect(result.state.step).toBe(1);
    expect(result.state.lossHistory).toEqual([11]);
    // The step never mutates the state it was given.
    expect(start.parameters.centroids).toEqual([
      [1, 1],
      [6, 7],
    ]);
    expect(start.step).toBe(0);
    expect(start.lossHistory).toEqual([]);
  });

  it("converges in the second step, with the WCSS staying 11", () => {
    const start = createKmeansState();
    const first = kmeans.trainStep(start, LAB_DATASET);
    const second = kmeans.trainStep(first.state, LAB_DATASET);
    expect(second.previousLoss).toBe(11);
    expect(second.loss).toBe(11);
    expect(second.state.parameters.centroids).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(second.state.step).toBe(2);
    expect(second.state.lossHistory).toEqual([11, 11]);
  });

  it("ends at WCSS 107 at K = 1, 8.17 at K = 3, and 5.33 at K = 4", () => {
    const one = trainToConvergence(LAB_DATASET, 1);
    expect(one.parameters.centroids).toEqual([[3.5, 4]]);
    expect(kmeans.loss(one, LAB_DATASET)).toBe(107);
    expect(one.step).toBe(2);

    const two = trainToConvergence(LAB_DATASET, 2);
    expect(kmeans.loss(two, LAB_DATASET)).toBe(11);
    expect(two.step).toBe(2);

    const three = trainToConvergence(LAB_DATASET, 3);
    expect(three.parameters.centroids[0][0]).toBeCloseTo(1.3333, 4);
    expect(three.parameters.centroids[0][1]).toBeCloseTo(1.3333, 4);
    expect(three.parameters.centroids[1]).toEqual([5.5, 6]);
    expect(three.parameters.centroids[2][0]).toBeCloseTo(1.6667, 4);
    expect(three.parameters.centroids[2][1]).toBeCloseTo(2.6667, 4);
    expect(kmeans.loss(three, LAB_DATASET)).toBeCloseTo(8.1667, 4);

    const four = trainToConvergence(LAB_DATASET, 4);
    expect(kmeans.loss(four, LAB_DATASET)).toBeCloseTo(5.3333, 4);
    expect(four.step).toBe(2);
  });

  it("gives each cluster 5.5 of the WCSS after the first step at K = 2", () => {
    const start = createKmeansState();
    const result = kmeans.trainStep(start, LAB_DATASET);
    const left = LAB_DATASET.slice(0, 6);
    const right = LAB_DATASET.slice(6);
    expect(
      withinClusterSumOfSquares(result.state.parameters.centroids, left),
    ).toBeCloseTo(5.5, 10);
    expect(
      withinClusterSumOfSquares(result.state.parameters.centroids, right),
    ).toBeCloseTo(5.5, 10);
  });

  it("assigns the test point to cluster 1 after training at K = 2, and to cluster 0 at K = 1", () => {
    const trained = trainToConvergence(LAB_DATASET, 2);
    expect(kmeans.predict(trained, [TEST_POINT.x, TEST_POINT.y])).toBe(
      TEST_POINT.expectedCluster,
    );
    expect(TEST_POINT.expectedCluster).toBe(1);
    const one = trainToConvergence(LAB_DATASET, 1);
    expect(kmeans.predict(one, [TEST_POINT.x, TEST_POINT.y])).toBe(0);
    // The test point is 0.5 from the trained right centroid.
    expect(
      euclideanDistance([TEST_POINT.x, TEST_POINT.y], [5.5, 6]),
    ).toBeCloseTo(0.5, 10);
  });

  it("keeps the centroid of an empty cluster where it is", () => {
    const centroids = updateCentroids(
      [
        [1, 1],
        [6, 7],
        [100, 100],
      ],
      LAB_DATASET,
      assignPoints(
        [
          [1, 1],
          [6, 7],
          [100, 100],
        ],
        LAB_DATASET,
      ),
    );
    expect(centroids[2]).toEqual([100, 100]);
  });

  it("breaks assignment ties to the lowest cluster number", () => {
    expect(
      nearestCentroidIndex(
        [
          [1, 1],
          [3, 1],
        ],
        [2, 1],
      ),
    ).toBe(0);
  });

  it("throws on an empty dataset, a wrong feature count, or a bad K", () => {
    const state = createKmeansState();
    expect(() => kmeans.loss(state, [])).toThrow("at least one point");
    expect(() =>
      kmeans.loss(state, [{ x: [1] }] as Dataset),
    ).toThrow("two input features");
    expect(() => farthestPointInit(LAB_DATASET, 0)).toThrow(
      "K must be at least 1",
    );
    expect(() => farthestPointInit(LAB_DATASET, 13)).toThrow(
      "not be larger than the number of points",
    );
    expect(() =>
      kmeans.loss(
        createKmeansState({ k: 2, centroids: [[1, 1]] }),
        LAB_DATASET,
      ),
    ).toThrow("must equal K");
  });
});
