import { describe, expect, it } from "vitest";

import {
  SAMJHO_K_VALUES,
  computeKnnSamjhoNumbers,
  type KnnLabPoint,
} from "./samjho-knn";
import { LAB_DATASET } from "../models/knn";

const POINTS: KnnLabPoint[] = LAB_DATASET.map((point) => ({
  x: point.x[0],
  y: point.x[1],
  class: point.y ?? 0,
}));

describe("KNN Samjho live numbers", () => {
  it("sorts the distance table nearest first for (3, 2.5)", () => {
    const numbers = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 3);
    expect(numbers.rows).toHaveLength(10);
    expect(numbers.rows[0]).toEqual({
      x: 3,
      y: 3,
      class: 1,
      distance: expect.closeTo(0.5, 4),
      rank: 1,
      isNeighbour: true,
    });
    expect(numbers.rows[1].distance).toBeCloseTo(1.118, 3);
    expect(numbers.rows[2].distance).toBeCloseTo(1.5, 10);
    expect(numbers.rows[3].isNeighbour).toBe(false);
  });

  it("votes 2 to 1 for class 0 at K = 3 and 1 to 0 for class 1 at K = 1", () => {
    const at3 = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 3);
    expect(at3.class0Votes).toBe(2);
    expect(at3.class1Votes).toBe(1);
    expect(at3.prediction).toBe(0);
    const at1 = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 1);
    expect(at1.class0Votes).toBe(0);
    expect(at1.class1Votes).toBe(1);
    expect(at1.prediction).toBe(1);
  });

  it("reports training error 0 at K = 3 and 0.10 at K = 5", () => {
    const at3 = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 3);
    expect(at3.trainingError).toBe(0);
    expect(at3.accuracy).toBe(1);
    const at5 = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 5);
    expect(at5.trainingError).toBeCloseTo(0.1, 10);
    expect(at5.accuracy).toBeCloseTo(0.9, 10);
  });

  it("lists the error at K = 1, 3, 5, 7, 9", () => {
    const numbers = computeKnnSamjhoNumbers(POINTS, { x: 3, y: 2.5 }, 3);
    expect(SAMJHO_K_VALUES).toEqual([1, 3, 5, 7, 9]);
    expect(numbers.errorByK).toEqual([
      { k: 1, error: 0 },
      { k: 3, error: 0 },
      { k: 5, error: expect.closeTo(0.1, 4) },
      { k: 7, error: expect.closeTo(0.1, 4) },
      { k: 9, error: expect.closeTo(0.1, 4) },
    ]);
  });

  it("returns zeros with no points", () => {
    const numbers = computeKnnSamjhoNumbers([], { x: 3, y: 2.5 }, 3);
    expect(numbers.rows).toEqual([]);
    expect(numbers.prediction).toBe(0);
    expect(numbers.trainingError).toBe(0);
  });
});
