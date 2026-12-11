import { describe, expect, it } from "vitest";

import {
  SAMJHO_K_VALUES,
  computeKmeansSamjhoNumbers,
  type KmeansLabPoint,
} from "./samjho-kmeans";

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

describe("kmeans samjho numbers", () => {
  it("assigns the six left points to cluster 0 and the six right points to cluster 1", () => {
    const samjho = computeKmeansSamjhoNumbers(LAB_POINTS, TEST_POINT, 2);
    expect(samjho.rows.map((row) => row.cluster)).toEqual([
      0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1,
    ]);
    expect(samjho.clusterSizes).toEqual([6, 6]);
    expect(samjho.initialCentroids).toEqual([
      [1, 1],
      [6, 7],
    ]);
    expect(samjho.convergedCentroids).toEqual([
      [1.5, 2],
      [5.5, 6],
    ]);
    expect(samjho.initialWcss).toBe(26);
    expect(samjho.convergedWcss).toBe(11);
  });

  it("measures each point distance to its own centroid", () => {
    const samjho = computeKmeansSamjhoNumbers(LAB_POINTS, TEST_POINT, 2);
    // (2, 2) is 0.5 from the left centroid (1.5, 2).
    expect(samjho.rows[4].distance).toBeCloseTo(0.5, 10);
    // (1, 1) is sqrt(0.25 + 1) from the left centroid.
    expect(samjho.rows[0].distance).toBeCloseTo(1.118, 3);
    // (6, 7) is sqrt(0.25 + 1) from the right centroid.
    expect(samjho.rows[11].distance).toBeCloseTo(1.118, 3);
  });

  it("assigns the test point to cluster 1, 0.5 from its centroid", () => {
    const samjho = computeKmeansSamjhoNumbers(LAB_POINTS, TEST_POINT, 2);
    expect(samjho.testPointCluster).toBe(1);
    expect(samjho.testPointDistance).toBeCloseTo(0.5, 10);
  });

  it("shows the WCSS by K, with the big fall ending at K = 2", () => {
    const samjho = computeKmeansSamjhoNumbers(LAB_POINTS, TEST_POINT, 2);
    expect(SAMJHO_K_VALUES).toEqual([1, 2, 3, 4]);
    expect(samjho.wcssByK).toEqual([
      { k: 1, wcss: 107 },
      { k: 2, wcss: 11 },
      { k: 3, wcss: expect.closeTo(8.1667, 4) },
      { k: 4, wcss: expect.closeTo(5.3333, 4) },
    ]);
    expect(samjho.wcssByK[0].wcss - samjho.wcssByK[1].wcss).toBe(96);
    expect(
      samjho.wcssByK[1].wcss - samjho.wcssByK[2].wcss,
    ).toBeCloseTo(2.8333, 4);
  });

  it("returns zeros with no points", () => {
    const samjho = computeKmeansSamjhoNumbers([], TEST_POINT, 2);
    expect(samjho.rows).toEqual([]);
    expect(samjho.convergedWcss).toBe(0);
    expect(samjho.testPointCluster).toBe(0);
    expect(samjho.wcssByK).toEqual([
      { k: 1, wcss: 0 },
      { k: 2, wcss: 0 },
      { k: 3, wcss: 0 },
      { k: 4, wcss: 0 },
    ]);
  });
});
