import { describe, expect, it } from "vitest";

import { computeKnnVotingSteps } from "./train-knn";
import type { KnnLabPoint } from "./samjho-knn";
import { LAB_DATASET } from "../models/knn";

const POINTS: KnnLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

describe("KNN voting steps", () => {
  it("reveals the nearest neighbour first and predicts class 1 at step 1", () => {
    const walkthrough = computeKnnVotingSteps(POINTS, { x: 3, y: 2.5 }, 3);
    expect(walkthrough.steps).toHaveLength(3);
    const first = walkthrough.steps[0];
    expect(first.revealedCount).toBe(1);
    expect(first.neighbour.point.x).toEqual([3, 3]);
    expect(first.neighbour.distance).toBeCloseTo(0.5, 10);
    expect(first.class0Votes).toBe(0);
    expect(first.class1Votes).toBe(1);
    expect(first.prediction).toBe(1);
  });

  it("flips the prediction to class 0 at step 3 with a 2 to 1 vote", () => {
    const walkthrough = computeKnnVotingSteps(POINTS, { x: 3, y: 2.5 }, 3);
    const second = walkthrough.steps[1];
    expect(second.neighbour.point.x).toEqual([2, 2]);
    expect(second.class0Votes).toBe(1);
    expect(second.class1Votes).toBe(1);
    // A tie after two neighbours goes to the nearest, class 1.
    expect(second.prediction).toBe(1);
    const third = walkthrough.steps[2];
    expect(third.neighbour.point.x).toEqual([3, 1]);
    expect(third.class0Votes).toBe(2);
    expect(third.class1Votes).toBe(1);
    expect(third.prediction).toBe(0);
    expect(walkthrough.finalPrediction).toBe(0);
  });

  it("reveals only K neighbours at K = 1 and K = 5", () => {
    expect(
      computeKnnVotingSteps(POINTS, { x: 3, y: 2.5 }, 1).steps,
    ).toHaveLength(1);
    const at5 = computeKnnVotingSteps(POINTS, { x: 3, y: 2.5 }, 5);
    expect(at5.steps).toHaveLength(5);
    expect(at5.finalPrediction).toBe(0);
    expect(at5.steps[4].class0Votes).toBe(3);
    expect(at5.steps[4].class1Votes).toBe(2);
  });

  it("returns no steps with no points", () => {
    const walkthrough = computeKnnVotingSteps([], { x: 3, y: 2.5 }, 3);
    expect(walkthrough.steps).toEqual([]);
    expect(walkthrough.finalPrediction).toBe(0);
  });
});
