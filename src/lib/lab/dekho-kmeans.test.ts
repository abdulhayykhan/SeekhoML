import { describe, expect, it } from "vitest";

import {
  INITIAL_CENTROIDS,
  KMEANS_TEST_POINT,
  LAB_POINT_CLUSTERS,
  TRAINED_CENTROIDS,
  kmeansDekhoVisualState,
  wcssAfterSteps,
} from "./dekho-kmeans";
import type { DekhoPoint } from "./dekho";

const LAB_POINTS: DekhoPoint[] = [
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

describe("kmeans dekho visual state", () => {
  it("shows only the points in the first stage, with no WCSS yet", () => {
    const visual = kmeansDekhoVisualState(LAB_POINTS, "points");
    expect(visual.showPoints).toBe(true);
    expect(visual.showLine).toBe(false);
    expect(visual.mse).toBeNull();
    expect(visual.centroids).toBeUndefined();
    expect(visual.pointClasses).toBeUndefined();
  });

  it("shows the starting centroids and WCSS 26 in the first-centroids stage", () => {
    expect(wcssAfterSteps(0)).toBe(26);
    const visual = kmeansDekhoVisualState(LAB_POINTS, "first-centroids");
    expect(visual.mse).toBe(26);
    expect(visual.centroids).toEqual([...INITIAL_CENTROIDS]);
    expect(visual.pointClasses).toEqual(LAB_POINT_CLUSTERS);
    expect(LAB_POINT_CLUSTERS).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  });

  it("moves the centroids to the cluster means and drops the WCSS to 11", () => {
    expect(wcssAfterSteps(1)).toBe(11);
    const visual = kmeansDekhoVisualState(LAB_POINTS, "centroids-move");
    expect(visual.mse).toBe(11);
    expect(visual.centroids).toEqual([...TRAINED_CENTROIDS]);
    expect(visual.centroids).toEqual([
      { x: 1.5, y: 2 },
      { x: 5.5, y: 6 },
    ]);
    expect(visual.pointClasses).toEqual(LAB_POINT_CLUSTERS);
  });

  it("keeps the WCSS at 11 and shows the test point once converged", () => {
    expect(wcssAfterSteps(2)).toBe(11);
    const visual = kmeansDekhoVisualState(LAB_POINTS, "converged");
    expect(visual.mse).toBe(11);
    expect(visual.centroids).toEqual([...TRAINED_CENTROIDS]);
    expect(visual.testPoint).toEqual(KMEANS_TEST_POINT);
    expect(KMEANS_TEST_POINT).toEqual({ x: 5.5, y: 6.5 });
  });

  it("falls back to showing only the points for an unknown stage", () => {
    const visual = kmeansDekhoVisualState(LAB_POINTS, "something-else");
    expect(visual.showPoints).toBe(true);
    expect(visual.mse).toBeNull();
    expect(visual.centroids).toBeUndefined();
  });
});
