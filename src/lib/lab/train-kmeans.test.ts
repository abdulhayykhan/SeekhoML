import { describe, expect, it } from "vitest";

import {
  computeKmeansTrainSteps,
  computeTestPointPrediction,
} from "./train-kmeans";
import type { KmeansLabPoint } from "./samjho-kmeans";
import {
  createKmeansState,
  farthestPointInit,
  kmeans,
  LAB_DATASET,
} from "@/lib/models/kmeans";

const LAB_POINTS: KmeansLabPoint[] = [
  { x: 1, y: 1 },
  { x: 1, y: 2 },
  { x: 1, y: 3 },
  { x: 2, y: 1 },
  { x: 2, y: 2 },
  { x: 2, y: 3 },
  { x: 5, y: 5 },
  { x: 5, y: 6 },
  { x: 5, y: 7 },
  { x: 6, y: 5 },
  { x: 6, y: 6 },
  { x: 6, y: 7 },
];

const TEST_POINT = { x: 5.5, y: 6.5 };

describe("kmeans train steps", () => {
  it("runs two steps at K = 2: one move, then convergence", () => {
    const walkthrough = computeKmeansTrainSteps(LAB_POINTS, 2);
    expect(walkthrough.totalSteps).toBe(2);
    expect(walkthrough.steps).toHaveLength(2);

    const first = walkthrough.steps[0];
    expect(first.step).toBe(1);
    expect(first.centroidsBefore).toEqual([
      [1, 1],
      [6, 7],
    ]);
    expect(first.centroidsAfter).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(first.clusterSizes).toEqual([6, 6]);
    expect(first.wcssBefore).toBe(26);
    expect(first.wcssAfter).toBe(11);
    expect(first.converged).toBe(false);

    const second = walkthrough.steps[1];
    expect(second.step).toBe(2);
    expect(second.centroidsBefore).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(second.centroidsAfter).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(second.wcssBefore).toBe(11);
    expect(second.wcssAfter).toBe(11);
    expect(second.converged).toBe(true);
  });

  it("runs two steps at K = 1 and K = 3 as well", () => {
    const one = computeKmeansTrainSteps(LAB_POINTS, 1);
    expect(one.totalSteps).toBe(2);
    expect(one.steps[0].centroidsAfter).toEqual([[3.5, 4]]);
    expect(one.steps[0].wcssAfter).toBe(107);

    const three = computeKmeansTrainSteps(LAB_POINTS, 3);
    expect(three.totalSteps).toBe(2);
    expect(three.steps[0].wcssBefore).toBe(17);
    expect(three.steps[0].wcssAfter).toBeCloseTo(8.1667, 4);
    expect(three.steps[0].clusterSizes).toEqual([3, 6, 3]);
  });

  it("returns no steps with no points", () => {
    expect(computeKmeansTrainSteps([], 2)).toEqual({
      steps: [],
      totalSteps: 0,
    });
  });

  it("predicts the test point cluster from a trained state", () => {
    const start = createKmeansState({
      k: 2,
      centroids: farthestPointInit(LAB_DATASET, 2),
    });
    const trained = kmeans.trainStep(start, LAB_DATASET).state;
    expect(computeTestPointPrediction(trained, TEST_POINT)).toBe(1);
    const one = kmeans.trainStep(
      createKmeansState({
        k: 1,
        centroids: farthestPointInit(LAB_DATASET, 1),
      }),
      LAB_DATASET,
    ).state;
    expect(computeTestPointPrediction(one, TEST_POINT)).toBe(0);
  });
});
