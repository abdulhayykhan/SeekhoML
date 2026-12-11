/**
 * Train Karo live numbers for K-Nearest Neighbours, Phase 3.
 *
 * Pure maths for the Train panel of the KNN lab. KNN has no
 * gradient descent, so there is no parameter update to show: each
 * voting step reveals one more nearest neighbour, in distance
 * order, and the vote tally updates live. Every number comes from
 * the same model module as Khelo and Samjho: the neighbours come
 * from sortedNeighbours, and the prediction after each step is
 * the majority vote of the neighbours revealed so far, with a tie
 * broken by the nearest neighbour, exactly as knn.predict does.
 */

import {
  majorityVote,
  sortedNeighbours,
  type NearestNeighbour,
} from "@/lib/models/knn";
import type { KnnLabPoint } from "./samjho-knn";

/** One voting step: one more neighbour revealed, tally updated. */
export interface KnnVotingStep {
  revealedCount: number;
  neighbour: NearestNeighbour;
  class0Votes: number;
  class1Votes: number;
  prediction: number;
}

/** The full voting walkthrough for one test point at K. */
export interface KnnVotingWalkthrough {
  steps: KnnVotingStep[];
  finalPrediction: number;
  sorted: NearestNeighbour[];
}

/**
 * Build the voting steps for the given points, test point, and K.
 * Step i reveals the i-th nearest neighbour. With no points there
 * are no steps and the prediction is class 0.
 */
export function computeKnnVotingSteps(
  points: KnnLabPoint[],
  testPoint: { x: number; y: number },
  k: number,
): KnnVotingWalkthrough {
  if (points.length === 0 || k < 1) {
    return { steps: [], finalPrediction: 0, sorted: [] };
  }
  const dataset = points.map((point) => ({
    x: [point.x, point.y],
    y: point.class,
  }));
  const sorted = sortedNeighbours(
    { k, trainingData: dataset },
    [testPoint.x, testPoint.y],
  );
  const revealed = sorted.slice(0, Math.min(k, sorted.length));
  const steps: KnnVotingStep[] = revealed.map((neighbour, index) => {
    const soFar = revealed.slice(0, index + 1);
    const class0Votes = soFar.filter(
      (item) => (item.point.y ?? 0) === 0,
    ).length;
    return {
      revealedCount: index + 1,
      neighbour,
      class0Votes,
      class1Votes: soFar.length - class0Votes,
      prediction: majorityVote(soFar),
    };
  });
  return {
    steps,
    finalPrediction: steps.length > 0 ? steps[steps.length - 1].prediction : 0,
    sorted,
  };
}
