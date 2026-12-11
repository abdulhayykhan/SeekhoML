import { describe, expect, it } from "vitest";

import {
  LAB_DATASET,
  createKnnState,
  euclideanDistance,
  knn,
  majorityVote,
  sortedNeighbours,
  type KnnParameters,
} from "./knn";
import type { ModelModule } from "./types";

// The ten points of the KNN lab: five of class 0 low on the left,
// five of class 1 high on the right, with one class 1 point at
// (3, 3) on its own between the two groups.
const LAB_POINTS = LAB_DATASET;

/** A KNN state that votes with the lab points at the given K. */
function labState(k: number) {
  return createKnnState({ k, trainingData: LAB_DATASET });
}

describe("KNN model module", () => {
  it("implements the shared model module interface", () => {
    const model: ModelModule<KnnParameters> = knn;
    expect(model.id).toBe("knn");
    expect(typeof model.createInitialState).toBe("function");
    expect(typeof model.trainStep).toBe("function");
    expect(typeof model.predict).toBe("function");
    expect(typeof model.loss).toBe("function");
    expect(model.createInitialState().parameters).toEqual({
      k: 3,
      trainingData: [],
    });
  });

  it("computes Euclidean distance for known pairs", () => {
    expect(euclideanDistance([3, 2.5], [3, 3])).toBeCloseTo(0.5, 10);
    expect(euclideanDistance([3, 2.5], [2, 2])).toBeCloseTo(1.118, 3);
    expect(euclideanDistance([3, 2.5], [3, 1])).toBeCloseTo(1.5, 10);
    expect(euclideanDistance([1, 1], [2, 2])).toBeCloseTo(1.4142, 4);
    expect(euclideanDistance([0, 0], [0, 0])).toBe(0);
    expect(() => euclideanDistance([1], [1, 2])).toThrow(
      "same number of features",
    );
  });

  it("sorts the neighbours of (3, 2.5) by distance, with the worked table", () => {
    const neighbours = sortedNeighbours(labState(3).parameters, [3, 2.5]);
    expect(neighbours.map((item) => item.point.x)).toEqual([
      [3, 3],
      [2, 2],
      [3, 1],
      [2, 1],
      [4, 4],
      [1, 2],
      [1, 1],
      [5, 4],
      [4, 5],
      [5, 5],
    ]);
    expect(neighbours.map((item) => item.distance)).toEqual([
      0.5, 1.118, 1.5, 1.8028, 1.8028, 2.0616, 2.5, 2.5, 2.6926, 3.2016,
    ].map((value) => expect.closeTo(value, 4)));
    // The 1.8028 tie orders (2, 1) before (4, 4), by x, and the
    // 2.5 tie orders (1, 1) before (5, 4), by x.
    expect(neighbours[3].point.x).toEqual([2, 1]);
    expect(neighbours[4].point.x).toEqual([4, 4]);
  });

  it("predicts class 1 at K = 1 and class 0 at K = 3 and K = 5 for (3, 2.5)", () => {
    expect(knn.predict(labState(1), [3, 2.5])).toBe(1);
    expect(knn.predict(labState(3), [3, 2.5])).toBe(0);
    expect(knn.predict(labState(5), [3, 2.5])).toBe(0);
    expect(knn.predict(labState(7), [3, 2.5])).toBe(0);
    expect(knn.predict(labState(9), [3, 2.5])).toBe(0);
  });

  it("breaks a tied vote with the nearest neighbour", () => {
    const neighbours = sortedNeighbours(labState(3).parameters, [3, 2.5]);
    // The first two neighbours are one class 1 and one class 0, so
    // the tie goes to the nearest, (3, 3) class 1.
    expect(majorityVote(neighbours.slice(0, 2))).toBe(1);
    // The first three neighbours vote 2 to 1 for class 0.
    expect(majorityVote(neighbours.slice(0, 3))).toBe(0);
  });

  it("has classification error 0 at K = 1 and K = 3 on the lab points", () => {
    expect(knn.loss(labState(1), LAB_POINTS)).toBe(0);
    expect(knn.loss(labState(3), LAB_POINTS)).toBe(0);
  });

  it("has classification error 0.10 at K = 5 and K = 7 on the lab points", () => {
    // At K = 5 the lone class 1 point (3, 3) is outvoted 3 to 2 by
    // class 0 neighbours, so 1 of 10 points is wrong.
    expect(knn.loss(labState(5), LAB_POINTS)).toBeCloseTo(0.1, 10);
    expect(knn.loss(labState(7), LAB_POINTS)).toBeCloseTo(0.1, 10);
    expect(knn.loss(labState(9), LAB_POINTS)).toBeCloseTo(0.1, 10);
    expect(knn.predict(labState(5), [3, 3])).toBe(0);
    expect(knn.predict(labState(3), [3, 3])).toBe(1);
  });

  it("computes loss from the same predictions as predict", () => {
    const state = labState(5);
    const expected =
      LAB_POINTS.reduce(
        (wrong, point) =>
          wrong + (knn.predict(state, point.x) !== (point.y ?? 0) ? 1 : 0),
        0,
      ) / LAB_POINTS.length;
    expect(knn.loss(state, LAB_POINTS)).toBeCloseTo(expected, 10);
    expect(expected).toBeCloseTo(0.1, 10);
  });

  it("trainStep returns the same parameters with the current loss", () => {
    const state = labState(3);
    const result = knn.trainStep(state, LAB_POINTS);

    expect(result.previousLoss).toBe(0);
    expect(result.loss).toBe(0);
    expect(result.state.parameters).toEqual(state.parameters);
    expect(result.state.parameters).not.toBe(state.parameters);
    expect(result.state.step).toBe(1);
    expect(result.state.lossHistory).toEqual([0]);
    expect(result.gradients).toBeUndefined();
  });

  it("does not mutate the state passed to trainStep", () => {
    const state = labState(3);
    knn.trainStep(state, LAB_POINTS);
    expect(state.parameters.k).toBe(3);
    expect(state.step).toBe(0);
    expect(state.lossHistory).toEqual([]);
  });

  it("rejects an empty dataset for loss and trainStep", () => {
    const state = labState(3);
    expect(() => knn.loss(state, [])).toThrow(
      "dataset must contain at least one point",
    );
    expect(() => knn.trainStep(state, [])).toThrow(
      "dataset must contain at least one point",
    );
  });

  it("rejects a point with no target value or a non-binary class", () => {
    const state = labState(3);
    expect(() => knn.loss(state, [{ x: [1, 1] }])).toThrow(
      "every dataset point must have a target value",
    );
    expect(() =>
      knn.loss(state, [{ x: [1, 1], y: 2 }]),
    ).toThrow("KNN expects class 0 or 1");
  });

  it("rejects a point that is not two dimensional", () => {
    const state = labState(3);
    expect(() =>
      knn.loss(state, [{ x: [1], y: 0 }]),
    ).toThrow("KNN expects two input features per point");
  });

  it("throws when there is no training data to vote with", () => {
    const state = createKnnState({ k: 3, trainingData: [] });
    expect(() => knn.predict(state, [3, 2.5])).toThrow(
      "no training data",
    );
    expect(() => knn.loss(state, LAB_POINTS)).toThrow("no training data");
  });

  it("throws when K is below 1", () => {
    const state = createKnnState({ k: 0, trainingData: LAB_DATASET });
    expect(() => knn.predict(state, [3, 2.5])).toThrow(
      "K must be at least 1",
    );
  });

  it("clamps K above the number of stored points to all of them", () => {
    const state = createKnnState({
      k: 20,
      trainingData: LAB_DATASET.slice(0, 3),
    });
    expect(knn.predict(state, [1, 1])).toBe(0);
  });
});
