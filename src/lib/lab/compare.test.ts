import { describe, expect, it } from "vitest";

import {
  compareValueAt,
  describeCompareTakeaway,
  runCompare,
  type CompareRun,
} from "./compare";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

// The visible lab points, copied here so the expected numbers below
// are checked against the same data the learner sees.
const LINEAR_POINTS: Dataset = [
  { x: [0], y: 1 },
  { x: [1], y: 2.8 },
  { x: [2], y: 5.2 },
  { x: [3], y: 6.9 },
  { x: [4], y: 9.1 },
  { x: [5], y: 10.8 },
];
const LOGISTIC_POINTS: Dataset = [0, 1, 2, 3, 4, 5, 6, 7].map((x) => ({
  x: [x],
  y: x < 4 ? 0 : 1,
}));

function linearCompare(rateA: number, rateB: number, cap = 100) {
  const initial = createLinearRegressionState({ slope: 0, intercept: 0 });
  return runCompare({
    initialState: initial,
    initialLoss: linearRegression.loss(initial, LINEAR_POINTS),
    trainStep: (state, learningRate) =>
      linearRegression.trainStep(state, LINEAR_POINTS, { learningRate }),
    learningRates: [rateA, rateB],
    cap,
  });
}

function logisticCompare(rateA: number, rateB: number, cap = 100) {
  const initial = createLogisticRegressionState({ weight: 0, bias: 0 });
  return runCompare({
    initialState: initial,
    initialLoss: logisticRegression.loss(initial, LOGISTIC_POINTS),
    trainStep: (state, learningRate) =>
      logisticRegression.trainStep(state, LOGISTIC_POINTS, { learningRate }),
    learningRates: [rateA, rateB],
    cap,
  });
}

describe("compare mode runs, Step 4.4", () => {
  it("runs linear learning rate 0.01 against 0.5 from the same start", () => {
    const [slow, fast] = linearCompare(0.01, 0.5);
    // Both start at the loss of m = 0, c = 0 on the lab points.
    expect(slow.losses[0]).toBeCloseTo(47.1566666667, 8);
    expect(fast.losses[0]).toBeCloseTo(47.1566666667, 8);
    // Independent arithmetic: at 0.01 the first step lands at MSE
    // 30.4005314630 and 100 steps reach 0.0376599158.
    expect(slow.losses[1]).toBeCloseTo(30.400531463, 8);
    expect(slow.steps).toBe(100);
    expect(slow.finalLoss).toBeCloseTo(0.0376599158, 8);
    expect(slow.status).toBe("reached-cap");
    // At 0.5 the first step overshoots to MSE 3705.3947685185, so
    // that curve stops there and is marked diverged.
    expect(fast.steps).toBe(1);
    expect(fast.finalLoss).toBeCloseTo(3705.3947685185, 6);
    expect(fast.status).toBe("diverged");
    expect(fast.divergedStep).toBe(1);
  });

  it("runs logistic learning rate 0.01 against 0.5 with known losses", () => {
    const [slow, fast] = logisticCompare(0.01, 0.5);
    // Both start at log loss ln(2) for w = 0, b = 0.
    expect(slow.losses[0]).toBeCloseTo(0.6931471806, 8);
    expect(fast.losses[0]).toBeCloseTo(0.6931471806, 8);
    expect(slow.losses[1]).toBeCloseTo(0.6833659, 6);
    expect(slow.steps).toBe(100);
    expect(slow.finalLoss).toBeCloseTo(0.5411687375, 8);
    expect(slow.status).toBe("reached-cap");
    expect(fast.losses[1]).toBeCloseTo(0.6207568307, 8);
    expect(fast.steps).toBe(100);
    expect(fast.finalLoss).toBeCloseTo(0.168447594, 8);
    expect(fast.status).toBe("reached-cap");
  });

  it("marks a logistic rate of 2 as diverged on the first step", () => {
    const [, run] = logisticCompare(0.5, 2);
    expect(run.steps).toBe(1);
    expect(run.finalLoss).toBeCloseTo(1.6051360732, 8);
    expect(run.status).toBe("diverged");
  });

  it("stops a curve whose loss stops being a finite number", () => {
    const [run] = runCompare({
      initialState: { step: 0, parameters: {}, lossHistory: [] },
      initialLoss: 10,
      trainStep: (state) => ({
        state: { step: state.step + 1, parameters: {}, lossHistory: [] },
        loss: Number.POSITIVE_INFINITY,
        previousLoss: 10,
      }),
      learningRates: [1, 1],
      cap: 100,
    });
    expect(run.status).toBe("diverged");
    expect(run.steps).toBe(1);
    // The non-finite value is kept out of the plotted losses, so the
    // chart never has to draw it, but the final loss says so honestly.
    expect(run.losses).toEqual([10]);
    expect(run.finalLoss).toBe(Number.POSITIVE_INFINITY);
  });

  it("reads both values at a step, holding an ended curve at its end", () => {
    const [slow, fast] = linearCompare(0.01, 0.5);
    expect(compareValueAt(slow, 1)).toEqual({
      value: slow.losses[1],
      ended: false,
    });
    const held = compareValueAt(fast, 50);
    expect(held.value).toBe(fast.finalLoss);
    expect(held.ended).toBe(true);
    expect(compareValueAt(slow, 0).value).toBeCloseTo(47.1566666667, 8);
  });
});

function fakeRun(partial: Partial<CompareRun>): CompareRun {
  return {
    label: "A",
    learningRate: 0.01,
    losses: [10, 5, 2],
    steps: 2,
    finalLoss: 2,
    status: "reached-cap",
    divergedStep: null,
    ...partial,
  };
}

describe("compare takeaway, Step 4.4", () => {
  it("names the diverged setting and the one that kept falling", () => {
    const [slow, fast] = linearCompare(0.01, 0.5);
    const text = describeCompareTakeaway(slow, fast, "MSE");
    expect(text).toContain("B (learning rate 0.5) diverged at step 1");
    expect(text).toContain("A (learning rate 0.01) kept falling");
    expect(text).toContain("0.0377");
  });

  it("names the lower final loss and the faster first step", () => {
    const [slow, fast] = logisticCompare(0.01, 0.5);
    const text = describeCompareTakeaway(slow, fast, "log loss");
    expect(text).toContain("B (learning rate 0.5) ended lower");
    expect(text).toContain("0.1684");
    expect(text).toContain("0.5412");
    expect(text).toContain("B was already lower after step 1");
  });

  it("says so plainly when both settings are the same", () => {
    const [a, b] = logisticCompare(0.5, 0.5);
    expect(describeCompareTakeaway(a, b, "log loss")).toContain(
      "Both settings use learning rate 0.5",
    );
  });

  it("handles both curves diverging", () => {
    const a = fakeRun({
      label: "A",
      learningRate: 0.5,
      losses: [10, 30],
      steps: 1,
      finalLoss: 30,
      status: "diverged",
      divergedStep: 1,
    });
    const b = fakeRun({
      label: "B",
      learningRate: 0.2,
      losses: [10, 8, 20],
      steps: 2,
      finalLoss: 20,
      status: "diverged",
      divergedStep: 2,
    });
    const text = describeCompareTakeaway(a, b, "MSE");
    expect(text).toContain("Both settings diverged");
    expect(text).toContain("B lasted longer");
  });
});
